import unittest,json,tempfile
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit,parse_qs
import update_activity as a

RSS=b'''<rss xmlns:letterboxd="https://letterboxd.com" version="2.0"><channel>
<item><letterboxd:filmTitle>New log</letterboxd:filmTitle><link>https://letterboxd.com/musicbesanity/film/new-log/</link><pubDate>Tue, 15 Dec 2026 10:00:00 GMT</pubDate><description><![CDATA[<p><img src="https://a.ltrbxd.com/poster.jpg"/></p><p>Watched on Tuesday December 15, 2026.</p>]]></description></item>
<item><letterboxd:filmTitle>Test film</letterboxd:filmTitle><letterboxd:filmYear>2020</letterboxd:filmYear><letterboxd:memberRating>4.5</letterboxd:memberRating><link>https://letterboxd.com/musicbesanity/film/test/</link><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate><description><![CDATA[<p><img src="https://a.ltrbxd.com/poster.jpg"/></p><p>A real written review.</p>]]></description></item>
</channel></rss>'''
def listen(ts,track='Song',album='Record'):
    return {'listened_at':ts,'track_metadata':{'artist_name':'Artist','track_name':track,'release_name':album,'additional_info':{'spotify_id':'spotify:track:example123'},'mbid_mapping':{'caa_release_mbid':'12345678-1234-1234-1234-123456789abc'}}}
class TestActivity(unittest.TestCase):
    def test_review(self):
        result=a.film_from_rss(RSS);self.assertEqual(result['title'],'Test film');self.assertEqual(result['rating'],4.5);self.assertEqual(result['review'],'A real written review.');self.assertTrue(result['poster'])
    def test_music(self):
        d=a.summarize_listens([listen(4),listen(3,'Other'),listen(2),listen(1,'Last','Another')]);self.assertEqual(d['album']['plays'],3);self.assertEqual(d['track']['plays'],2);self.assertEqual(d['recent']['name'],'Song');self.assertTrue(d['album']['image'].startswith('https://coverartarchive.org/'))
    def test_empty(self):
        self.assertIsNone(a.summarize_listens([])['album'])
    def test_pagination(self):
        now=2000000; data=[listen(now-i) for i in range(253)]+[listen(now-7*86400-3)]
        def get(url):
            q=parse_qs(urlsplit(url).query); mx=int(q['max_ts'][0]); count=int(q['count'][0]);return json.dumps({'payload':{'listens':[x for x in data if x['listened_at']<mx][:count]}}).encode()
        with patch.object(a.time,'time',return_value=now),patch.object(a,'get',side_effect=get):
            self.assertEqual(len(a.fetch_listens()),253)
    def test_failure_keeps_data(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'activity.json';p.write_text(json.dumps({'film':{'title':'Prior','status':'ok'},'music':{'status':'ok','album':{'name':'Prior album'}}}))
            with patch.object(a,'DATA',p),patch.object(a,'get',side_effect=OSError('offline')):
                self.assertEqual(a.update(),['film','music']);d=json.loads(p.read_text());self.assertEqual(d['film']['title'],'Prior');self.assertEqual(d['film']['status'],'error');self.assertEqual(d['music']['album']['name'],'Prior album')
if __name__=='__main__':unittest.main()
