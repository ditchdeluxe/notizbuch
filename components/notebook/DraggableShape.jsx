import React, { useState, useRef, useEffect } from 'react';
import { Trash2, Move } from 'lucide-react';

export default function DraggableShape({ shape, onUpdate, onDelete, containerRef }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isSelected, setIsSelected] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, shapeX: 0, shapeY: 0 });
  const resizeStart = useRef({ x: 0, y: 0, width: 0, height: 0 });

  const handleMouseDown = (e) => {
    if (isEditing) return;
    e.stopPropagation();
    setIsSelected(true);
    setIsDragging(true);
    
    const containerRect = containerRef?.current?.getBoundingClientRect() || { left: 0, top: 0 };
    dragStart.current = { 
      x: e.clientX, 
      y: e.clientY, 
      shapeX: shape.x, 
      shapeY: shape.y 
    };
  };

  const handleResizeStart = (e) => {
    e.stopPropagation();
    setIsResizing(true);
    resizeStart.current = {
      x: e.clientX,
      y: e.clientY,
      width: shape.width,
      height: shape.height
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
        onUpdate({ 
          width: Math.max(30, resizeStart.current.width + dx),
          height: Math.max(30, resizeStart.current.height + dy)
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, onUpdate]);

  // Click outside to deselect
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (isSelected && !e.target.closest(`[data-shape-id="${shape.id}"]`)) {
        setIsSelected(false);
        setIsEditing(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isSelected, shape.id]);

  return (
    <div
      data-shape-id={shape.id}
      style={{
        position: 'absolute',
        left: shape.x,
        top: shape.y,
        width: shape.width,
        height: shape.height,
        cursor: isDragging ? 'grabbing' : 'grab',
        zIndex: isSelected ? 100 : 10,
      }}
      onMouseDown={handleMouseDown}
      onDoubleClick={() => setIsEditing(true)}
    >
      {/* Shape Content - SVG or Image */}
      {shape.type === 'image' ? (
        <img 
          src={shape.src} 
          alt="" 
          style={{ 
            width: '100%', 
            height: '100%', 
            objectFit: 'cover',
            borderRadius: '8px',
            pointerEvents: 'none'
          }} 
          draggable={false}
        />
      ) : (
        <div 
          style={{ width: '100%', height: '100%' }}
          dangerouslySetInnerHTML={{ 
            __html: shape.svg
              .replace(/width="[^"]*"/, `width="${shape.width}"`)
              .replace(/height="[^"]*"/, `height="${shape.height}"`)
              .replace(/viewBox="[^"]*"/, `viewBox="0 0 ${shape.originalWidth || 60} ${shape.originalHeight || 60}"`)
          }} 
        />
      )}
      
      {/* Text overlay - only for non-image shapes */}
      {shape.type !== 'image' && (shape.text || isEditing) && (
        <div
          style={{
            position: 'absolute',
            inset: '15%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: isEditing ? 'auto' : 'none',
          }}
        >
          {isEditing ? (
            <textarea
              autoFocus
              value={shape.text || ''}
              onChange={(e) => onUpdate({ text: e.target.value })}
              onBlur={() => setIsEditing(false)}
              onKeyDown={(e) => e.key === 'Escape' && setIsEditing(false)}
              className="w-full h-full bg-transparent border-none outline-none resize-none text-center text-sm"
              style={{ color: shape.textColor || '#000' }}
              placeholder="Text..."
            />
          ) : (
            <span className="text-sm text-center" style={{ color: shape.textColor || '#000' }}>
              {shape.text}
            </span>
          )}
        </div>
      )}

      {/* Chart title */}
      {shape.isChart && shape.chartTitle && (
        <div 
          className="absolute -top-6 left-0 text-xs font-semibold text-[#7D7D7D] whitespace-nowrap"
          style={{ pointerEvents: 'none' }}
        >
          {shape.chartTitle}
        </div>
      )}

      {/* Selection UI */}
      {isSelected && (
        <>
          <div className="absolute inset-0 border-2 border-blue-500 pointer-events-none rounded" />
          
          {/* Move handle */}
          <div 
            className="absolute -top-6 left-1/2 -translate-x-1/2 bg-blue-500 text-white px-1.5 py-0.5 rounded text-xs flex items-center gap-1 cursor-grab"
            onMouseDown={handleMouseDown}
          >
            <Move className="w-3 h-3" />
          </div>
          
          {/* Delete button */}
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="absolute -top-6 -right-1 bg-red-500 text-white p-1 rounded hover:bg-red-600"
          >
            <Trash2 className="w-3 h-3" />
          </button>
          
          {/* Resize handle */}
          <div
            className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 cursor-se-resize rounded-sm"
            onMouseDown={handleResizeStart}
          />
        </>
      )}
    </div>
  );
}