import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';
import { Cloud, Sun, CloudRain, CloudSnow, CloudLightning, Wind, MapPin, Settings } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

const weatherIcons = {
  'Clear': Sun,
  'Clouds': Cloud,
  'Rain': CloudRain,
  'Drizzle': CloudRain,
  'Snow': CloudSnow,
  'Thunderstorm': CloudLightning,
  'default': Wind
};

export default function HeaderClock() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [weather, setWeather] = useState(null);
  const [location, setLocation] = useState('Winnenden');
  const [tempLocation, setTempLocation] = useState('Winnenden');
  const [isEditing, setIsEditing] = useState(false);

  // Load saved location
  useEffect(() => {
    const savedLocation = localStorage.getItem('weatherLocation');
    if (savedLocation) {
      setLocation(savedLocation);
      setTempLocation(savedLocation);
    }
  }, []);

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch weather
  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const result = await base44.integrations.Core.InvokeLLM({
          prompt: `Get current weather for ${location}, Germany. Return temperature in Celsius and main weather condition.`,
          add_context_from_internet: true,
          response_json_schema: {
            type: "object",
            properties: {
              temperature: { type: "number" },
              condition: { type: "string" },
              description: { type: "string" }
            }
          }
        });
        setWeather(result);
      } catch (error) {
        console.error('Weather fetch error:', error);
      }
    };

    fetchWeather();
    const weatherInterval = setInterval(fetchWeather, 600000); // Update every 10 min
    return () => clearInterval(weatherInterval);
  }, [location]);

  const handleSaveLocation = () => {
    setLocation(tempLocation);
    localStorage.setItem('weatherLocation', tempLocation);
    setIsEditing(false);
  };

  const WeatherIcon = weather ? (weatherIcons[weather.condition] || weatherIcons.default) : Cloud;

  return (
    <div className="flex items-center gap-1.5 md:gap-3 text-xs md:text-sm text-[#6e6e6e] flex-wrap justify-end">
      <span className="hidden md:inline font-medium">{format(currentTime, 'EEEE', { locale: de })}</span>
      <span className="hidden md:inline text-[#b1b0a1]">|</span>
      <span>{format(currentTime, 'dd.MM.yyyy')}</span>
      <span className="text-[#b1b0a1]">|</span>
      <span className="font-bold text-[#000000] tabular-nums">{format(currentTime, 'HH:mm:ss')}</span>
      <span className="text-[#b1b0a1]">|</span>
      
      <Popover open={isEditing} onOpenChange={setIsEditing}>
        <PopoverTrigger asChild>
          <button 
            className="flex items-center gap-1 md:gap-1.5 hover:text-[#000000] transition-colors"
            title={weather ? `${weather.description || weather.condition} in ${location}` : `Wetter für ${location} wird geladen...`}
          >
            <WeatherIcon className="w-3.5 h-3.5 md:w-4 md:h-4" />
            {weather ? (
              <span>{Math.round(weather.temperature)}°C</span>
            ) : (
              <span>...</span>
            )}
            <MapPin className="w-3 h-3 hidden md:inline" />
            <span className="hidden md:inline">{location}</span>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64" align="end">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#6e6e6e]" />
              <span className="text-sm font-medium">Standort ändern</span>
            </div>
            <Input
              value={tempLocation}
              onChange={(e) => setTempLocation(e.target.value)}
              placeholder="Stadt eingeben..."
              className="text-sm"
            />
            <Button 
              onClick={handleSaveLocation} 
              className="w-full bg-[#FFED00] text-[#000000] hover:bg-[#E8D800]"
              size="sm"
            >
              Speichern
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}