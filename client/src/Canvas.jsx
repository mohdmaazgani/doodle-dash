import { useEffect, useRef, useState } from 'react';
const COLORS = ['#1c2340','#ffffff','#e5484d','#ff8b2c','#ffd60a','#2fb457','#1ca7ec','#3b50d6','#9b4dca','#ef6fae','#8b5a2b','#8a8f9c'];

export default function Canvas({ socket, canDraw }) {
  const ref = useRef(), down = useRef(false);
  const [color, setColor] = useState(COLORS[0]), [size, setSize] = useState(6);

  useEffect(() => {
    const c = ref.current.getContext('2d');
    const line = ({ color, size, from, to }) => {
      Object.assign(c, { strokeStyle: color, lineWidth: size, lineCap: 'round', lineJoin: 'round' });
      c.beginPath(); c.moveTo(...from); c.lineTo(...to); c.stroke();
    };
    const redraw = strokes => {
      c.clearRect(0, 0, 800, 600);
      strokes.forEach(s => s.points.forEach((p, i) => line({ ...s, from: s.points[i - 1] ?? p, to: p })));
    };
    socket.on('draw_data', line).on('canvas_sync', redraw);
    socket.emit('sync_canvas');
    return () => { socket.off('draw_data', line).off('canvas_sync', redraw); };
  }, [socket]);

  // screen pixels -> fixed 800x600 space, so all screen sizes match
  const at = e => { const r = ref.current.getBoundingClientRect(); return { x: (e.clientX - r.left) * 800 / r.width, y: (e.clientY - r.top) * 600 / r.height }; };
  const stop = () => { if (down.current) socket.emit('draw_end'); down.current = false; };

  return <div>
    <canvas ref={ref} width="800" height="600" className={canDraw ? 'pen' : ''}
      onPointerDown={e => { if (!canDraw) return; e.currentTarget.setPointerCapture(e.pointerId); down.current = true; socket.emit('draw_start', { ...at(e), color, size }); }}
      onPointerMove={e => down.current && socket.emit('draw_move', at(e))}
      onPointerUp={stop} onPointerCancel={stop} />
    {canDraw && <div className="tools">
      {COLORS.map(c => <button key={c} aria-label={'Color ' + c} className={'swatch' + (c === color ? ' on' : '')} style={{ background: c }} onClick={() => setColor(c)} />)}
      {[3, 6, 14, 30].map(s => <button key={s} aria-label={'Size ' + s} className={s === size ? 'on' : ''} onClick={() => setSize(s)}><i style={{ width: s / 2 + 3, height: s / 2 + 3 }} /></button>)}
      <button onClick={() => setColor('#ffffff')}>Eraser</button>
      <button onClick={() => socket.emit('draw_undo')}>Undo</button>
      <button onClick={() => socket.emit('canvas_clear')}>Clear</button>
    </div>}
  </div>;
}
