
import React, { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'

const INITIAL_CENTER = { lng: 141.3545, lat: 43.0621 } // 札幌駅
const INITIAL_ZOOM = 12.2
const LS_KEY = 'sapporo-story-progress-v1'

const storyData = [
  {
    id: 'chap-1',
    title: '第1章：大通公園の風',
    summary: '雪解けの芝生に、古い手紙の切れ端。拾うと、次の場所へのヒントが…',
    lngLat: { lng: 141.3545, lat: 43.0596 },
    image: 'https://images.unsplash.com/photo-1581320543526-bf2b6bd6c2ce?auto=format&fit=crop&w=1200&q=60',
    ecUrl: 'https://example-shop.com/products/sapporo-blend',
    ecLabel: 'お土産：札幌ブレンドコーヒー',
  },
  {
    id: 'chap-2',
    title: '第2章：狸小路の足音',
    summary: 'アーケードに反響する足音。振り返ると、誰もいない。',
    lngLat: { lng: 141.3534, lat: 43.0562 },
    image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=1200&q=60',
    ecUrl: 'https://example-shop.com/products/ramen-set',
    ecLabel: 'お土産：限定ラーメンセット',
  },
  {
    id: 'chap-3',
    title: '第3章：すすきの、灯りの向こう',
    summary: 'ネオンの向こうに、見えてはいけない案内板が一瞬だけ。',
    lngLat: { lng: 141.3568, lat: 43.0545 },
    image: 'https://images.unsplash.com/photo-1508154048109-de555266b1ee?auto=format&fit=crop&w=1200&q=60',
    ecUrl: 'https://example-shop.com/products/sweets-box',
    ecLabel: 'お土産：札幌スイーツ詰め合わせ',
  },
]

function loadProgress(){
  try{ const raw = localStorage.getItem(LS_KEY); return raw ? JSON.parse(raw) : { cleared: [] } } catch { return { cleared: [] } }
}
function saveProgress(p){ localStorage.setItem(LS_KEY, JSON.stringify(p)) }

export default function App(){
  const [progress, setProgress] = useState(loadProgress())
  const [activeId, setActiveId] = useState(storyData[0]?.id ?? null)
  const mapRef = useRef(null)
  const mapObj = useRef(null)

  const clearedSet = new Set(progress.cleared)
  const clearedPct = useMemo(() => Math.round((clearedSet.size / storyData.length) * 100), [progress])

  useEffect(() => saveProgress(progress), [progress])

  useEffect(() => {
    if(!mapRef.current || mapObj.current) return
    mapRef.current.style.width = '100%'
    mapRef.current.style.height = '100%'
    const map = new maplibregl.Map({
      container: mapRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
      },
      center: [INITIAL_CENTER.lng, INITIAL_CENTER.lat],
      zoom: INITIAL_ZOOM,
      dragRotate: false,
      pitchWithRotate: false,
    })
    mapObj.current = map

    storyData.forEach((spot) => {
      const el = document.createElement('div')
      el.className = 'ml-marker'
      el.style.cssText = 'width:16px;height:16px;background:#111;border:2px solid #fff;border-radius:9999px;box-shadow:0 1px 3px rgba(0,0,0,.3);cursor:pointer;'
      el.title = spot.title
      el.addEventListener('click', () => {
        setActiveId(spot.id)
        map.flyTo({ center: [spot.lngLat.lng, spot.lngLat.lat], zoom: 14.5 })
      })
      new maplibregl.Marker({ element: el }).setLngLat([spot.lngLat.lng, spot.lngLat.lat]).addTo(map)
    })

    return () => map.remove()
  }, [])

  const active = storyData.find(s => s.id === activeId) ?? storyData[0]

  function focus(spotId){
    const s = storyData.find(x => x.id === spotId)
    if(!s || !mapObj.current) return
    setActiveId(spotId)
    mapObj.current.flyTo({ center: [s.lngLat.lng, s.lngLat.lat], zoom: 14.5 })
  }
  function checkIn(spotId){
    if(clearedSet.has(spotId)) return
    const next = { cleared: Array.from(new Set([...progress.cleared, spotId])) }
    setProgress(next)
  }

  return (
    <div className="app">
      <div className="left">
        <div className="header"><h1 className="h1">Sapporo Story Map</h1><div className="caption">日本語版 MVP</div></div>

        <div className="card">
          <div className="caption">進捗</div>
          <div className="progress"><div style={{ width: `${clearedPct}%` }} /></div>
          <div className="caption">{clearedPct}% 完了</div>
          <div className="badges">
            {storyData.map(s => (
              <button key={s.id} className={`badge ${clearedSet.has(s.id)?'done':''}`} onClick={()=>focus(s.id)}>
                {s.title.replace(/^第\\d+章：?\\s?/, '')}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="caption">現在の章</div>
          {active.image && <img src={active.image} alt="spot" className="hero" />}
          <div style={{fontWeight:600, marginTop:8}}>{active.title}</div>
          <p style={{fontSize:14, lineHeight:1.7}}>{active.summary}</p>
          <div style={{display:'flex', gap:8}}>
            <button className="btn primary" onClick={()=>checkIn(active.id)}>チェックイン</button>
            <button className="btn" onClick={()=>focus(active.id)}>地図で見る</button>
          </div>
          <div style={{marginTop:8}}>
            {active.ecUrl ? (
              <a href={active.ecUrl} target="_blank" rel="noreferrer" className="btn">🛒 {active.ecLabel}</a>
            ) : (
              <span className="caption">関連商品（準備中）</span>
            )}
          </div>
        </div>

        <footer>
          編集：`src/App.jsx` の `storyData` を編集してください。<br/>
          Map data © OpenStreetMap contributors
        </footer>
      </div>

      <div className="mapWrap">
        <div ref={mapRef} className="map" />
      </div>
    </div>
  )
}
