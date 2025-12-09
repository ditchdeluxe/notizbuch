import React, { useState, useRef, useEffect } from 'react';
import { X, Move, Type, Trash2, Copy, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SHAPES = {
  rectangle: { name: 'Rechteck', path: (w, h) => `M 0 0 L ${w} 0 L ${w} ${h} L 0 ${h} Z` },
  roundedRect: { name: 'Abgerundet', path: (w, h) => {
    const r = Math.min(w, h) * 0.15;
    return `M ${r} 0 L ${w-r} 0 Q ${w} 0 ${w} ${r} L ${w} ${h-r} Q ${w} ${h} ${w-r} ${h} L ${r} ${h} Q 0 ${h} 0 ${h-r} L 0 ${r} Q 0 0 ${r} 0 Z`;
  }},
  circle: { name: 'Kreis', path: (w, h) => {
    const rx = w/2, ry = h/2;
    return `M ${rx} 0 A ${rx} ${ry} 0 1 1 ${rx} ${h} A ${rx} ${ry} 0 1 1 ${rx} 0 Z`;
  }},
  triangle: { name: 'Dreieck', path: (w, h) => `M ${w/2} 0 L ${w} ${h} L 0 ${h} Z` },
  diamond: { name: 'Raute', path: (w, h) => `M ${w/2} 0 L ${w} ${h/2} L ${w/2} ${h} L 0 ${h/2} Z` },
  pentagon: { name: 'Fünfeck', path: (w, h) => {
    const cx = w/2, cy = h/2, r = Math.min(w, h)/2;
    const points = [];
    for (let i = 0; i < 5; i++) {
      const angle = (i * 72 - 90) * Math.PI / 180;
      points.push(`${cx + r * Math.cos(angle)} ${cy + r * Math.sin(angle)}`);
    }
    return `M ${points.join(' L ')} Z`;
  }},
  hexagon: { name: 'Sechseck', path: (w, h) => {
    const cx = w/2, cy = h/2, r = Math.min(w, h)/2;
    const points = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i * 60 - 90) * Math.PI / 180;
      points.push(`${cx + r * Math.cos(angle)} ${cy + r * Math.sin(angle)}`);
    }
    return `M ${points.join(' L ')} Z`;
  }},
  star: { name: 'Stern', path: (w, h) => {
    const cx = w/2, cy = h/2, outer = Math.min(w, h)/2, inner = outer * 0.4;
    const points = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const angle = (i * 36 - 90) * Math.PI / 180;
      points.push(`${cx + r * Math.cos(angle)} ${cy + r * Math.sin(angle)}`);
    }
    return `M ${points.join(' L ')} Z`;
  }},
  arrow: { name: 'Pfeil', path: (w, h) => `M 0 ${h*0.3} L ${w*0.6} ${h*0.3} L ${w*0.6} 0 L ${w} ${h/2} L ${w*0.6} ${h} L ${w*0.6} ${h*0.7} L 0 ${h*0.7} Z` },
  callout: { name: 'Sprechblase', path: (w, h) => {
    const r = Math.min(w, h) * 0.1;
    return `M ${r} 0 L ${w-r} 0 Q ${w} 0 ${w} ${r} L ${w} ${h*0.7-r} Q ${w} ${h*0.7} ${w-r} ${h*0.7} L ${w*0.3} ${h*0.7} L ${w*0.2} ${h} L ${w*0.15} ${h*0.7} L ${r} ${h*0.7} Q 0 ${h*0.7} 0 ${h*0.7-r} L 0 ${r} Q 0 0 ${r} 0 Z`;
  }},
};

const COLORS = [
  '#FFED00', '#000000', '#238c96', '#4b8969', '#b1b0a1',
  '#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899',
  '#ffffff', '#f3f4f6', '#d1d5db', '#6b7280', '#1f2937'
];

function Shape({ shape, isSelected, onSelect, onUpdate, onDelete, onDuplicate, containerRef }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, shapeX: 0, shapeY: 0 });
  const resizeStart = useRef({ x: 0, y: 0, width: 0, height: 0, shapeX: 0, shapeY: 0 });

  const handleMouseDown = (e) => {
    if (isEditing) return;
    e.stopPropagation();
    onSelect();
    setIsDragging(true);
    dragStart.current = { 
      x: e.clientX, 
      y: e.clientY, 
      shapeX: shape.x, 
      shapeY: shape.y 
    };
  };

  const handleResizeStart = (e, handle) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeHandle(handle);
    resizeStart.current = {
      x: e.clientX,
      y: e.clientY,
      width: shape.width,
      height: shape.height,
      shapeX: shape.x,
      shapeY: shape.y
    };
  };

  useEffect(() => {
    if (!isDragging && !isResizing) return;

    const handleMouseMove = (e) => {
      if (isDragging) {
        const dx = e.clientX - dragStart.current.x;
        const dy = e.clientY - dragStart.current.y;
        onUpdate({ 
          x: Math.max(0, dragStart.current.shapeX + dx),
          y: Math.max(0, dragStart.current.shapeY + dy)
        });
      } else if (isResizing) {
        const dx = e.clientX - resizeStart.current.x;
        const dy = e.clientY - resizeStart.current.y;
        let newWidth = resizeStart.current.width;
        let newHeight = resizeStart.current.height;
        let newX = resizeStart.current.shapeX;
        let newY = resizeStart.current.shapeY;

        if (resizeHandle.includes('e')) newWidth = Math.max(40, resizeStart.current.width + dx);
        if (resizeHandle.includes('w')) {
          newWidth = Math.max(40, resizeStart.current.width - dx);
          newX = resizeStart.current.shapeX + dx;
        }
        if (resizeHandle.includes('s')) newHeight = Math.max(40, resizeStart.current.height + dy);
        if (resizeHandle.includes('n')) {
          newHeight = Math.max(40, resizeStart.current.height - dy);
          newY = resizeStart.current.shapeY + dy;
        }

        onUpdate({ width: newWidth, height: newHeight, x: newX, y: newY });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      setResizeHandle(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, resizeHandle, onUpdate]);

  const shapeConfig = SHAPES[shape.type];
  const pathD = shapeConfig?.path(shape.width, shape.height) || SHAPES.rectangle.path(shape.width, shape.height);

  return (
    <div
      style={{
        position: 'absolute',
        left: shape.x,
        top: shape.y,
        width: shape.width,
        height: shape.height,
        cursor: isDragging ? 'grabbing' : 'grab',
      }}
      onMouseDown={handleMouseDown}
      onDoubleClick={() => setIsEditing(true)}
    >
      <svg width="100%" height="100%" viewBox={`0 0 ${shape.width} ${shape.height}`} preserveAspectRatio="none">
        <path
          d={pathD}
          fill={shape.fill || '#FFED00'}
          stroke={shape.stroke || '#000000'}
          strokeWidth={shape.strokeWidth || 2}
        />
      </svg>
      
      {/* Text content */}
      <div
        style={{
          position: 'absolute',
          inset: '10%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          overflow: 'hidden',
          pointerEvents: isEditing ? 'auto' : 'none',
        }}
      >
        {isEditing ? (
          <textarea
            autoFocus
            value={shape.text || ''}
            onChange={(e) => onUpdate({ text: e.target.value })}
            onBlur={() => setIsEditing(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setIsEditing(false);
            }}
            className="w-full h-full bg-transparent border-none outline-none resize-none text-center"
            style={{
              fontSize: shape.fontSize || 14,
              color: shape.textColor || '#000000',
              fontWeight: shape.fontWeight || 'normal',
            }}
            placeholder="Text eingeben..."
          />
        ) : (
          <span
            style={{
              fontSize: shape.fontSize || 14,
              color: shape.textColor || '#000000',
              fontWeight: shape.fontWeight || 'normal',
              wordBreak: 'break-word',
            }}
          >
            {shape.text}
          </span>
        )}
      </div>

      {/* Selection handles */}
      {isSelected && !isEditing && (
        <>
          <div className="absolute inset-0 border-2 border-blue-500 pointer-events-none" />
          {/* Resize handles */}
          {['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((handle) => {
            const positions = {
              nw: { top: -4, left: -4, cursor: 'nw-resize' },
              n: { top: -4, left: '50%', transform: 'translateX(-50%)', cursor: 'n-resize' },
              ne: { top: -4, right: -4, cursor: 'ne-resize' },
              e: { top: '50%', right: -4, transform: 'translateY(-50%)', cursor: 'e-resize' },
              se: { bottom: -4, right: -4, cursor: 'se-resize' },
              s: { bottom: -4, left: '50%', transform: 'translateX(-50%)', cursor: 's-resize' },
              sw: { bottom: -4, left: -4, cursor: 'sw-resize' },
              w: { top: '50%', left: -4, transform: 'translateY(-50%)', cursor: 'w-resize' },
            };
            return (
              <div
                key={handle}
                className="absolute w-2 h-2 bg-white border border-blue-500 rounded-sm"
                style={{ ...positions[handle] }}
                onMouseDown={(e) => handleResizeStart(e, handle)}
              />
            );
          })}
        </>
      )}
    </div>
  );
}

export default function ShapeEditor({ isOpen, onClose, onInsert }) {
  const [shapes, setShapes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedShapeType, setSelectedShapeType] = useState('rectangle');
  const [fillColor, setFillColor] = useState('#FFED00');
  const [strokeColor, setStrokeColor] = useState('#000000');
  const containerRef = useRef(null);

  const selectedShape = shapes.find(s => s.id === selectedId);

  const addShape = (type) => {
    const newShape = {
      id: Date.now().toString(),
      type,
      x: 100 + shapes.length * 20,
      y: 100 + shapes.length * 20,
      width: 120,
      height: 100,
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: 2,
      text: '',
      fontSize: 14,
      textColor: '#000000',
    };
    setShapes([...shapes, newShape]);
    setSelectedId(newShape.id);
  };

  const updateShape = (id, updates) => {
    setShapes(shapes.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const deleteShape = (id) => {
    setShapes(shapes.filter(s => s.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const duplicateShape = (id) => {
    const shape = shapes.find(s => s.id === id);
    if (shape) {
      const newShape = { ...shape, id: Date.now().toString(), x: shape.x + 20, y: shape.y + 20 };
      setShapes([...shapes, newShape]);
      setSelectedId(newShape.id);
    }
  };

  const handleInsert = () => {
    if (shapes.length === 0) return;
    
    // Insert each shape as a draggable element
    shapes.forEach(shape => {
      const shapeConfig = SHAPES[shape.type];
      const pathD = shapeConfig?.path(shape.width, shape.height) || SHAPES.rectangle.path(shape.width, shape.height);
      
      let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${shape.width}" height="${shape.height}" viewBox="0 0 ${shape.width} ${shape.height}">`;
      svgContent += `<path d="${pathD}" fill="${shape.fill}" stroke="${shape.stroke}" stroke-width="${shape.strokeWidth}"/>`;
      svgContent += `</svg>`;
      
      const shapeData = {
        svg: svgContent,
        width: shape.width,
        height: shape.height,
        originalWidth: shape.width,
        originalHeight: shape.height,
        text: shape.text || '',
        textColor: shape.textColor || '#000000',
      };
      
      // Create a marker element that the RichTextEditor will intercept
      const html = `<div data-draggable-shape='${JSON.stringify(shapeData)}'></div>`;
      onInsert(html);
    });
    
    onClose();
    setShapes([]);
    setSelectedId(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Delete' && selectedId) {
      deleteShape(selectedId);
    }
  };

  useEffect(() => {
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, selectedId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[900px] h-[700px] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#FFED00]" />
            Formen-Editor
          </h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>Abbrechen</Button>
            <Button 
              onClick={handleInsert}
              disabled={shapes.length === 0}
              className="bg-[#FFED00] text-black hover:bg-[#FFED00]/80"
            >
              Einfügen
            </Button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Left sidebar - Shape picker */}
          <div className="w-48 border-r p-3 overflow-y-auto bg-gray-50">
            <p className="text-xs font-semibold text-gray-500 mb-2">FORMEN</p>
            <div className="grid grid-cols-3 gap-1">
              {Object.entries(SHAPES).map(([key, shape]) => (
                <button
                  key={key}
                  onClick={() => addShape(key)}
                  className="p-2 hover:bg-gray-200 rounded transition-colors aspect-square flex items-center justify-center"
                  title={shape.name}
                >
                  <svg width="28" height="28" viewBox="0 0 40 40">
                    <path d={shape.path(40, 40)} fill={fillColor} stroke={strokeColor} strokeWidth="1" />
                  </svg>
                </button>
              ))}
            </div>

            <p className="text-xs font-semibold text-gray-500 mt-4 mb-2">FÜLLFARBE</p>
            <div className="grid grid-cols-5 gap-1">
              {COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => {
                    setFillColor(color);
                    if (selectedId) updateShape(selectedId, { fill: color });
                  }}
                  className={`w-6 h-6 rounded border ${fillColor === color ? 'ring-2 ring-blue-500' : 'border-gray-300'}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            <p className="text-xs font-semibold text-gray-500 mt-4 mb-2">RAHMENFARBE</p>
            <div className="grid grid-cols-5 gap-1">
              {COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => {
                    setStrokeColor(color);
                    if (selectedId) updateShape(selectedId, { stroke: color });
                  }}
                  className={`w-6 h-6 rounded border ${strokeColor === color ? 'ring-2 ring-blue-500' : 'border-gray-300'}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {/* Canvas area */}
          <div 
            ref={containerRef}
            className="flex-1 bg-white relative overflow-auto"
            style={{ backgroundImage: 'radial-gradient(circle, #ddd 1px, transparent 1px)', backgroundSize: '20px 20px' }}
            onClick={() => setSelectedId(null)}
          >
            {shapes.map((shape) => (
              <Shape
                key={shape.id}
                shape={shape}
                isSelected={selectedId === shape.id}
                onSelect={() => setSelectedId(shape.id)}
                onUpdate={(updates) => updateShape(shape.id, updates)}
                onDelete={() => deleteShape(shape.id)}
                onDuplicate={() => duplicateShape(shape.id)}
                containerRef={containerRef}
              />
            ))}

            {shapes.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <Layers className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Klicken Sie links auf eine Form, um sie hinzuzufügen</p>
                  <p className="text-sm mt-1">Doppelklick zum Bearbeiten von Text</p>
                </div>
              </div>
            )}
          </div>

          {/* Right sidebar - Properties */}
          {selectedShape && (
            <div className="w-48 border-l p-3 bg-gray-50">
              <p className="text-xs font-semibold text-gray-500 mb-2">EIGENSCHAFTEN</p>
              
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-gray-600">Breite</label>
                  <input
                    type="number"
                    value={Math.round(selectedShape.width)}
                    onChange={(e) => updateShape(selectedId, { width: parseInt(e.target.value) || 40 })}
                    className="w-full px-2 py-1 text-sm border rounded"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Höhe</label>
                  <input
                    type="number"
                    value={Math.round(selectedShape.height)}
                    onChange={(e) => updateShape(selectedId, { height: parseInt(e.target.value) || 40 })}
                    className="w-full px-2 py-1 text-sm border rounded"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Schriftgröße</label>
                  <input
                    type="number"
                    value={selectedShape.fontSize || 14}
                    onChange={(e) => updateShape(selectedId, { fontSize: parseInt(e.target.value) || 14 })}
                    className="w-full px-2 py-1 text-sm border rounded"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-600">Textfarbe</label>
                  <div className="grid grid-cols-5 gap-1 mt-1">
                    {COLORS.slice(0, 10).map((color) => (
                      <button
                        key={color}
                        onClick={() => updateShape(selectedId, { textColor: color })}
                        className={`w-5 h-5 rounded border ${selectedShape.textColor === color ? 'ring-2 ring-blue-500' : 'border-gray-300'}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-1 mt-4">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => duplicateShape(selectedId)}
                  className="flex-1"
                >
                  <Copy className="w-3 h-3" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => deleteShape(selectedId)}
                  className="flex-1 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Footer hints */}
        <div className="px-4 py-2 border-t bg-gray-50 text-xs text-gray-500 flex gap-4">
          <span>🖱️ Ziehen zum Verschieben</span>
          <span>📐 Ecken ziehen zum Skalieren</span>
          <span>✏️ Doppelklick für Text</span>
          <span>🗑️ Entf-Taste zum Löschen</span>
        </div>
      </div>
    </div>
  );
}