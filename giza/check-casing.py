import json,re,unittest,math
from pathlib import Path
p=Path(__file__).parent
html=(p/'index.html').read_text()
d=json.loads((p/'registry.json').read_text())
def embedded(i):
 return json.loads(re.search(r'<script id="'+i+r'" type="application/json">(.*?)</script>',html,re.S)[1])
class Casing(unittest.TestCase):
 def test_source_join(self):
  q=d['khufu_south_casing']
  self.assertEqual(len(q['point_ids']),99)
  self.assertEqual(len(set(q['point_ids'])),99)
  campaign=next(x for x in embedded('campaign-snapshot')['campaigns'] if x['campaign_id']=='GDFS-2015')
  witness=json.loads((p/'casing-source-witness.json').read_text())
  self.assertEqual(witness['sha'],q['kmz_sha256'])
  for pid,(i,e,n,z) in zip(q['point_ids'],witness['rows'],strict=True):
   self.assertEqual(campaign['points'][i][:4],[pid,e,n,z])
  for i,*_ in witness['rows']: self.assertTrue(0<=i<1100)
  self.assertNotIn(campaign['points'][99][0],q['point_ids'])
 def test_derived_not_measured(self):
  q=d['khufu_south_casing']; self.assertEqual(q['scope'],'BOUNDED_IDEALIZED_PATCH')
  self.assertIsNone(q['verified_transform']);self.assertIsNone(q['neighbor_fit'])
  self.assertGreaterEqual(len(q['hull_ENZ']),3)
  c=q['centroid_ENZ']; n=q['normal_ENZ']
  self.assertTrue(all(abs(sum((a-b)*z for a,b,z in zip(v,c,n)))<3e-6 for v in q['hull_ENZ']))
  self.assertAlmostEqual(q['slope_from_horizontal_deg'],51.659745,places=5)
 def test_relation_and_registry(self):
  self.assertEqual(d,embedded('giza-live-registry'))
  r=next(r for r in d['relations'] if r['from']=='KHUFU_SOUTH_CASING_SEGMENT')
  self.assertEqual(r['to'],'KHUFU_PYRAMID')
  self.assertEqual(r['physical_energy_coupling'],'UNKNOWN')
  self.assertEqual(len(d['observations']),275)
if __name__=='__main__':unittest.main()
