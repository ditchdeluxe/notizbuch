import React from 'react';

export default function StatsCard({ 
  title, 
  value, 
  icon: Icon, 
  color, 
  bgColor, 
  borderColor,
  onClick,
  isClickable = false
}) {
  const Component = isClickable ? 'button' : 'div';
  
  return (
    <Component 
      className={`bg-white border border-[#D4D4D4] border-l-4 ${borderColor} rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow w-full text-left ${isClickable ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-[#7D7D7D] font-medium">{title}</p>
          <p className="text-3xl font-bold text-[#000000] mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-xl ${bgColor}`}>
          <Icon className={`w-6 h-6 ${color}`} />
        </div>
      </div>
    </Component>
  );
}