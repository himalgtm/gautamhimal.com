"""Publish only public review and rolling seven-day ListenBrainz summaries."""
import json, re, sys, time
from collections import Counter
from pathlib import Path
from datetime import datetime, timezone, timedelta
from urllib.request import Request, urlopen
from urllib.parse import urlencode, quote, urlsplit
from html.parser import HTMLParser
from email.utils import parsedate_to_datetime
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data/activity.json'
FEED = 'https://letterboxd.com/musicbesanity/rss/'
NOW = datetime.now(timezone.utc).isoformat()

def get(url):
    req = Request(url, headers={'User-Agent': 'HimalPortfolio/1.0 (personal public activity feed)', 'Accept': '*/*'})
    with urlopen(req, timeout=25) as r:
        data = r.read(4_000_001)
        if len(data) > 4_000_000: raise ValueError('Response too large')
        return data

class Description(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True); self.parts=[]; self.poster=None; self.skip=0; self.feed(html)
    def handle_starttag(self, tag, attrs):
        if tag in ('script','style'): self.skip+=1
        if tag=='img' and not self.poster: self.poster=dict(attrs).get('src')
        if tag in ('p','br','div'): self.parts.append(' ')
    def handle_endtag(self, tag):
        if tag in ('script','style'): self.skip=max(0,self.skip-1)
        if tag in ('p','div'): self.parts.append(' ')
    def handle_data(self, data):
        if not self.skip: self.parts.append(data)
    @property
    def text(self): return ' '.join(''.join(self.parts).split())

def local(item, name):
    return next((n.text or '' for n in item if n.tag.rsplit('}',1)[-1]==name), '')

def film_from_rss(raw):
    root=ET.fromstring(raw); channel=root.find('channel')
    if channel is None: raise ValueError('Not an RSS feed')
    candidates=[]
    for i in channel.findall('item'):
        title=local(i,'filmTitle'); url=local(i,'link'); desc=Description(local(i,'description'))
        if not title or not url.startswith('https://letterboxd.com/musicbesanity/film/') or not desc.text: continue
        # Reviews can have no rating; generated diary-only descriptions are excluded.
        # Unreviewed diary logs sometimes contain a generated sentence, not a review.
        if re.match(r'^(?:watched|rewatched)(?: on |,|\s|$)',desc.text,re.I) and re.fullmatch(r'(?:watched|rewatched)(?: on)? [\w ,./-]+\.?',desc.text,re.I): continue
        if re.fullmatch(r'(?:watched|rewatched)\.?',desc.text,re.I): continue
        if re.fullmatch(r'(?:watched|rewatched) on [^.!?]+[.!]?',desc.text,re.I): continue
        spoiler=bool(re.search(r'\b(?:contains spoilers|may contain spoilers|spoiler warning)\b',desc.text,re.I))
        review='Spoilers in this review — read it on Letterboxd.' if spoiler else desc.text
        if len(review)>260: review=review[:257].rsplit(' ',1)[0]+'…'
        try: rating=float(local(i,'memberRating')); rating=rating if 0<=rating<=5 else None
        except ValueError: rating=None
        try: published=parsedate_to_datetime(local(i,'pubDate')).timestamp()
        except (ValueError,TypeError,OverflowError): published=0
        candidates.append((published,{'status':'ok','updatedAt':NOW,'title':title,'year':local(i,'filmYear'),'rating':rating,'review':review,'url':url,'watched':local(i,'watchedDate'),'poster':desc.poster}))
    return max(candidates,key=lambda x:x[0])[1] if candidates else {'status':'empty','updatedAt':NOW}

USER = 'musicbesanity'
PROFILE = 'https://listenbrainz.org/user/' + USER + '/'
API = 'https://api.listenbrainz.org/1/user/' + USER


def fetch_listens():
    """Read a complete rolling 7-day window, using exclusive timestamp pagination."""
    end = int(time.time()) + 1
    cutoff = end - 7 * 86400
    cursor = end
    all_listens = []
    for _ in range(100):
        # ListenBrainz API permits max_ts OR min_ts, not both. Filter locally.
        raw = json.loads(get(API + '/listens?' + urlencode({'count':100, 'max_ts':cursor})))
        batch = raw['payload']['listens']
        if not batch: break
        times = [int(x['listened_at']) for x in batch]
        all_listens.extend(x for x in batch if cutoff <= int(x['listened_at']) < end)
        oldest = min(times)
        if oldest < cutoff or len(batch) < 100: break
        if oldest >= cursor: raise ValueError('ListenBrainz pagination stalled')
        # Re-read the boundary second with max_ts=oldest+1; avoid dropping tied timestamps.
        boundary = json.loads(get(API + '/listens?' + urlencode({'count':100, 'max_ts':oldest+1})))['payload']['listens']
        tied = [x for x in boundary if int(x['listened_at']) == oldest]
        if len(tied) >= 100: raise ValueError('Too many listens at one timestamp')
        all_listens = [x for x in all_listens if int(x['listened_at']) != oldest] + tied
        cursor = oldest
    else: raise ValueError('ListenBrainz history exceeded pagination limit')
    return sorted(all_listens,key=lambda x:int(x['listened_at']),reverse=True)


def music_metadata(listen):
    t=listen.get('track_metadata') or {}; a=t.get('additional_info') or {}; mapping=t.get('mbid_mapping') or {}
    artist=t.get('artist_name') or mapping.get('artist_name') or 'Unknown artist'
    track=t.get('track_name') or mapping.get('recording_name') or ''
    album=t.get('release_name') or mapping.get('release_name') or ''
    # Use the original Spotify ID only when it is a valid track URI or URL.
    spotify=a.get('spotify_id') or a.get('origin_url') or ''
    match=re.fullmatch(r'(?:spotify:track:|https://open\.spotify\.com/track/)([A-Za-z0-9]+)(?:\?.*)?',str(spotify))
    track_url='https://open.spotify.com/track/'+match[1] if match else PROFILE
    mbid=mapping.get('caa_release_mbid') or mapping.get('release_mbid') or a.get('release_mbid') or ''
    cover='https://coverartarchive.org/release/'+mbid+'/front-250' if isinstance(mbid,str) and re.fullmatch(r'[0-9a-fA-F-]{36}',mbid) else None
    return {'artist':artist,'track':track,'album':album,'url':track_url,'image':cover}


def summarize_listens(listens):
    albums,tracks=Counter(),Counter(); am,tm={},{}; recent=None
    for listen in listens:
        m=music_metadata(listen)
        if not m['track']: continue
        if recent is None: recent={'name':m['track'],'artist':m['artist'],'url':m['url']}
        key=(m['artist'].casefold(),m['track'].casefold());tracks[key]+=1;tm.setdefault(key,m)
        if m['album']:
            key=(m['artist'].casefold(),m['album'].casefold());albums[key]+=1
            if key not in am or not am[key]['image'] and m['image']:am[key]=m
    def top(counter,meta,kind):
        if not counter:return None
        k,plays=counter.most_common(1)[0];m=meta[k]
        return {'name':m[kind],'artist':m['artist'],'plays':plays,'url':PROFILE if kind=='album' else m['url'],'image':m['image']}
    return {'status':'ok','updatedAt':NOW,'album':top(albums,am,'album'),'track':top(tracks,tm,'track'),'recent':recent,'profile':PROFILE,'listenCount':len(listens)}


def update():
    data=json.loads(DATA.read_text(encoding='utf-8')) if DATA.exists() else {}
    failed=[]
    for key,fetch in [('film',lambda:film_from_rss(get(FEED))),('music',lambda:summarize_listens(fetch_listens()))]:
        try:
            fresh=fetch()
            # RSS only exposes recent entries; preserve an older written review if none is in the current window.
            if key=='film' and fresh['status']=='empty' and data.get(key,{}).get('title'):
                prior=data[key];prior['status']='no_recent_review';prior['checkedAt']=NOW
            else: data[key]=fresh
            print(key+': '+('refreshed' if fresh['status']=='ok' else 'feed reachable; no matching entries'))
        except Exception as e:
            print(f'{key}: refresh failed: {type(e).__name__}: {e}',file=sys.stderr)
            old=data.setdefault(key,{});old['status']='error';old['checkedAt']=NOW;failed.append(key)
    DATA.parent.mkdir(parents=True,exist_ok=True)
    temp=DATA.with_suffix('.tmp');temp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');temp.replace(DATA)
    if failed: print('::warning::Public activity refresh failed for '+', '.join(failed)+'; last known data retained.')
    return failed

if __name__=='__main__': update()
