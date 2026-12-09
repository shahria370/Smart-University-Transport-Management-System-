import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { MapPin, Pencil, Plus, Route as RouteIcon, Trash2, X, Navigation } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Empty, Modal, PageHeader, Skeletons } from '../components/ui.jsx';
import { errMsg } from '../utils/format.js';
import 'leaflet/dist/leaflet.css';

const blank = { name: '', start_point: '', end_point: 'DIU Campus', distance_km: '', description: '', stops: [{ stop_name: '', lat: '', lng: '', arrival_offset_min: 0 }, { stop_name: 'DIU Campus', lat: '23.877', lng: '90.320', arrival_offset_min: 60 }] };

function FocusMap({ route }) {
  const map = useMap();
  useEffect(() => {
    const pts = (route?.stops || []).filter(s => Number.isFinite(Number(s.lat)) && Number.isFinite(Number(s.lng))).map(s => [Number(s.lat), Number(s.lng)]);
    if (pts.length) map.fitBounds(pts, { padding: [28, 28] });
  }, [route, map]);
  return null;
}

export default function RoutesPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [routes, setRoutes] = useState(null);
  const [edit, setEdit] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState('');

  const load = () => api.get('/routes').then(({ data }) => { setRoutes(data.routes); if (data.routes[0] && !selectedId) setSelectedId(data.routes[0].id); });
  useEffect(() => { load(); }, []);
  const selected = useMemo(() => routes?.find(r => r.id === selectedId) || routes?.[0], [routes, selectedId]);
  const filtered = useMemo(() => (routes || []).filter(r => `${r.name} ${r.start_point} ${r.end_point}`.toLowerCase().includes(filter.toLowerCase())), [routes, filter]);

  const save = async () => { try { if (edit.id) await api.put(`/routes/${edit.id}`, edit); else await api.post('/routes', edit); toast.success('Route saved'); setEdit(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const remove = async (r) => { if (!window.confirm(`Remove "${r.name}" and its schedules?`)) return; try { await api.delete(`/routes/${r.id}`); toast.success('Route removed'); if (selectedId === r.id) setSelectedId(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });
  const setStop = (i, k) => (e) => setEdit({ ...edit, stops: edit.stops.map((s, j) => j === i ? { ...s, [k]: e.target.value } : s) });
  const addStop = () => setEdit({ ...edit, stops: [...edit.stops.slice(0, -1), { stop_name: '', lat: '', lng: '', arrival_offset_min: 0 }, edit.stops[edit.stops.length - 1]] });
  const dropStop = (i) => setEdit({ ...edit, stops: edit.stops.filter((_, j) => j !== i) });

  return <>
    <PageHeader title="Bangladesh route map" subtitle="Click a route or stop to open it on the interactive map. Map data is stored in MySQL and reused by live tracking.">
      {isAdmin && <button className="btn btn-primary" onClick={() => setEdit(blank)}><Plus size={18}/> Add route</button>}
    </PageHeader>
    <div className="route-map-layout">
      <div className="route-list-panel">
        <div className="field"><label htmlFor="route-search">Search routes / locations</label><input id="route-search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Mirpur, Uttara, Dhanmondi…" /></div>
        {!routes ? <Skeletons n={3}/> : filtered.length === 0 ? <Empty icon={RouteIcon} title="No matching routes"/> : filtered.map(r => (
          <button key={r.id} className={`route-select-card${selected?.id === r.id ? ' selected' : ''}`} onClick={() => setSelectedId(r.id)}>
            <div className="route-select-top"><span className="plate">{r.distance_km} km</span><Navigation size={17}/></div>
            <h3>{r.name}</h3><p>{r.start_point} → {r.end_point}</p>
            <small>{r.stops.length} stops · click to focus map</small>
          </button>
        ))}
      </div>
      <div className="route-map-box">
        <MapContainer center={[23.685, 90.3563]} zoom={9} scrollWheelZoom style={{height:'100%',width:'100%'}}>
          <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
          <FocusMap route={selected}/>
          {(routes || []).map(r => {
            const pts = r.stops.filter(s=>s.lat && s.lng).map(s=>[Number(s.lat),Number(s.lng)]);
            return pts.length > 1 ? <Polyline key={r.id} positions={pts} pathOptions={{color:r.id===selected?.id?'#0ea5e9':'#64748b',weight:r.id===selected?.id?6:3,opacity:r.id===selected?.id?0.9:0.55}} eventHandlers={{click:()=>setSelectedId(r.id)}}/> : null;
          })}
          {(selected?.stops || []).filter(s=>s.lat && s.lng).map((s,i)=><CircleMarker key={s.id || i} center={[Number(s.lat),Number(s.lng)]} radius={i===0||i===selected.stops.length-1?9:7} pathOptions={{color:'#0c1b2e',weight:2,fillColor:i===0?'#ffb81c':i===selected.stops.length-1?'#12a36b':'#2f80ed',fillOpacity:1}} eventHandlers={{click:()=>setSelectedId(selected.id)}}><Tooltip direction="top">{s.stop_name}</Tooltip><Popup><b>{s.stop_name}</b><br/>{selected.name}<br/>Stop {i+1} of {selected.stops.length}<br/><a href={`https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}`} target="_blank" rel="noreferrer">Open location</a></Popup></CircleMarker>)}
        </MapContainer>
      </div>
    </div>

    <div className="route-cards-grid">
      {(filtered || []).map(r => <article key={r.id} className="card"><h3>{r.name}</h3><p className="muted">{r.distance_km} km · {r.description || 'University transport route'}</p><ul className="timeline">{r.stops.map((s,i)=><li key={s.id || i} className={i===r.stops.length-1?'end':''}><span>{s.stop_name}</span><small>{i===0?'Start':`+${s.arrival_offset_min} min`}</small></li>)}</ul>{isAdmin&&<div className="row-actions" style={{marginTop:14}}><button className="btn btn-ghost btn-sm" onClick={()=>setEdit(r)}><Pencil size={15}/> Edit</button><button className="btn btn-danger btn-sm" onClick={()=>remove(r)}><Trash2 size={15}/> Remove</button></div>}</article>)}
    </div>

    <Modal open={!!edit} title={edit?.id?'Edit route':'Add route'} onClose={()=>setEdit(null)} footer={<><button className="btn btn-ghost" onClick={()=>setEdit(null)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save route</button></>}>
      {edit&&<><div className="form-grid"><div className="field full"><label>Route name</label><input value={edit.name} onChange={set('name')}/></div><div className="field"><label>Start point</label><input value={edit.start_point} onChange={set('start_point')}/></div><div className="field"><label>End point</label><input value={edit.end_point} onChange={set('end_point')}/></div><div className="field"><label>Distance (km)</label><input type="number" step="0.1" value={edit.distance_km} onChange={set('distance_km')}/></div><div className="field"><label>Note</label><input value={edit.description||''} onChange={set('description')}/></div></div><h3 style={{margin:'20px 0 4px'}}>Stops</h3><p className="hint" style={{marginBottom:10}}>Latitude/longitude place the stop on the Bangladesh live map.</p>{edit.stops.map((s,i)=><div className="stop-row" key={i}><input placeholder="Stop name" value={s.stop_name} onChange={setStop(i,'stop_name')}/><input placeholder="Lat" inputMode="decimal" value={s.lat??''} onChange={setStop(i,'lat')}/><input placeholder="Lng" inputMode="decimal" value={s.lng??''} onChange={setStop(i,'lng')}/><input placeholder="Min" inputMode="numeric" value={s.arrival_offset_min} onChange={setStop(i,'arrival_offset_min')}/><button className="btn btn-ghost btn-icon btn-sm" onClick={()=>dropStop(i)} disabled={edit.stops.length<=2}><X size={16}/></button></div>)}<button className="btn btn-ghost btn-sm" onClick={addStop}><MapPin size={15}/> Add stop</button></>}
    </Modal>
  </>;
}
