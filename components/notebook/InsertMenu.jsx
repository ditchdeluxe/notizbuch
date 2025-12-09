import React, { useState } from 'react';
import { 
  Smile, 
  Hash, 
  PieChart, 
  Shapes,
  Plus,
  Circle,
  Square,
  Triangle,
  Minus,
  ArrowRight,
  Star,
  Table,
  BoxSelect,
  PenTool
} from 'lucide-react';
import ShapeEditor from './ShapeEditor';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';

// Emoji categories
const emojiCategories = {
  'Häufig': ['😀', '😊', '👍', '❤️', '🎉', '✅', '⭐', '🔥', '💡', '📌', '📝', '✨', '🚀', '💪', '👏', '🤝'],
  'Gesichter': ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '😎', '🤓', '🧐'],
  'Gesten': ['👍', '👎', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '👋', '🤚', '🖐️', '✋', '🖖', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '🦿', '🦵', '🦶', '👂', '🦻', '👃', '🧠', '👀', '👁️', '👅', '👄'],
  'Herzen': ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '♥️', '💑', '💏', '👨‍❤️‍👨', '👩‍❤️‍👩'],
  'Symbole': ['⭐', '🌟', '✨', '💫', '⚡', '🔥', '💥', '❄️', '🌈', '☀️', '🌙', '⭕', '✅', '❌', '❓', '❗', '💯', '🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🟤', '▶️', '⏸️', '⏹️', '⏺️', '⏭️', '⏮️', '⏩', '⏪', '🔀', '🔁', '🔂', '🔄', '🔃', '➕', '➖', '➗', '✖️', '♾️', '💲', '💱', '™️', '©️', '®️', '〰️', '➰', '➿', '🔚', '🔙', '🔛', '🔝', '🔜', '✔️', '☑️', '🔘', '🔳', '🔲', '▪️', '▫️', '◾', '◽', '◼️', '◻️', '🟥', '🟧', '🟨', '🟩', '🟦', '🟪', '⬛', '⬜', '🟫'],
  'Büro': ['📝', '📋', '📌', '📍', '📎', '🖇️', '📏', '📐', '✂️', '🗃️', '🗄️', '🗑️', '📁', '📂', '🗂️', '📰', '🗞️', '📓', '📔', '📒', '📕', '📗', '📘', '📙', '📚', '📖', '🔖', '🔗', '📧', '📨', '📩', '📤', '📥', '📦', '📫', '📪', '📬', '📭', '📮', '🗳️', '✏️', '✒️', '🖋️', '🖊️', '🖌️', '🖍️', '📅', '📆', '🗒️', '🗓️', '📇', '📈', '📉', '📊', '💹', '🧮'],
  'Natur': ['🌸', '🌷', '🌹', '🥀', '🌺', '🌻', '🌼', '🌱', '🌲', '🌳', '🌴', '🌵', '🌾', '🌿', '☘️', '🍀', '🍁', '🍂', '🍃', '🍄', '🐚', '🌍', '🌎', '🌏', '🌐', '🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘', '🌙', '🌚', '🌛', '🌜', '☀️', '🌝', '🌞', '⭐', '🌟', '🌠', '☁️', '⛅', '⛈️', '🌤️', '🌥️', '🌦️', '🌧️', '🌨️', '🌩️', '🌪️', '🌫️', '🌬️', '🌀', '🌈', '🌂', '☂️', '☔', '⚡', '❄️', '☃️', '⛄', '☄️', '🔥', '💧', '🌊'],
  'Essen': ['🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🥒', '🌶️', '🫑', '🌽', '🥕', '🧄', '🧅', '🥔', '🍠', '🥐', '🥯', '🍞', '🥖', '🥨', '🧀', '🥚', '🍳', '🧈', '🥞', '🧇', '🥓', '🥩', '🍗', '🍖', '🌭', '🍔', '🍟', '🍕', '🫓', '🥪', '🥙', '🧆', '🌮', '🌯', '🫔', '🥗', '🥘', '🫕', '🥫', '🍝', '🍜', '🍲', '🍛', '🍣', '🍱', '🥟', '🦪', '🍤', '🍙', '🍚', '🍘', '🍥', '🥠', '🥮', '🍢', '🍡', '🍧', '🍨', '🍦', '🥧', '🧁', '🍰', '🎂', '🍮', '🍭', '🍬', '🍫', '🍿', '🍩', '🍪', '🌰', '🥜', '🍯', '🥛', '🍼', '☕', '🫖', '🍵', '🧃', '🥤', '🧋', '🍶', '🍺', '🍻', '🥂', '🍷', '🥃', '🍸', '🍹', '🧉', '🍾', '🧊'],
  'Aktivität': ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🪃', '🥅', '⛳', '🪁', '🏹', '🎣', '🤿', '🥊', '🥋', '🎽', '🛹', '🛼', '🛷', '⛸️', '🥌', '🎿', '⛷️', '🏂', '🪂', '🏋️', '🤼', '🤸', '⛹️', '🤺', '🤾', '🏌️', '🏇', '⛸️', '🏊', '🤽', '🚣', '🧗', '🚵', '🚴', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🏵️', '🎗️', '🎫', '🎟️', '🎪', '🤹', '🎭', '🩰', '🎨', '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🪘', '🎷', '🎺', '🪗', '🎸', '🪕', '🎻', '🎲', '♟️', '🎯', '🎳', '🎮', '🎰', '🧩'],
  'Reisen': ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🦯', '🦽', '🦼', '🛴', '🚲', '🛵', '🏍️', '🛺', '🚨', '🚔', '🚍', '🚘', '🚖', '🚡', '🚠', '🚟', '🚃', '🚋', '🚞', '🚝', '🚄', '🚅', '🚈', '🚂', '🚆', '🚇', '🚊', '🚉', '✈️', '🛫', '🛬', '🛩️', '💺', '🛰️', '🚀', '🛸', '🚁', '🛶', '⛵', '🚤', '🛥️', '🛳️', '⛴️', '🚢', '⚓', '🪝', '⛽', '🚧', '🚦', '🚥', '🚏', '🗺️', '🗿', '🗽', '🗼', '🏰', '🏯', '🏟️', '🎡', '🎢', '🎠', '⛲', '⛱️', '🏖️', '🏝️', '🏜️', '🌋', '⛰️', '🏔️', '🗻', '🏕️', '⛺', '🛖', '🏠', '🏡', '🏘️', '🏚️', '🏗️', '🏭', '🏢', '🏬', '🏣', '🏤', '🏥', '🏦', '🏨', '🏪', '🏫', '🏩', '💒', '🏛️', '⛪', '🕌', '🕍', '🛕', '🕋', '⛩️', '🛤️', '🛣️', '🗾', '🎑', '🏞️', '🌅', '🌄', '🌠', '🎇', '🎆', '🌇', '🌆', '🏙️', '🌃', '🌌', '🌉', '🌁'],
  'Berufe': ['👨‍⚕️', '👩‍⚕️', '👨‍🎓', '👩‍🎓', '👨‍🏫', '👩‍🏫', '👨‍⚖️', '👩‍⚖️', '👨‍🌾', '👩‍🌾', '👨‍🍳', '👩‍🍳', '👨‍🔧', '👩‍🔧', '👨‍🏭', '👩‍🏭', '👨‍💼', '👩‍💼', '👨‍🔬', '👩‍🔬', '👨‍💻', '👩‍💻', '👨‍🎤', '👩‍🎤', '👨‍🎨', '👩‍🎨', '👨‍✈️', '👩‍✈️', '👨‍🚀', '👩‍🚀', '👨‍🚒', '👩‍🚒', '👮', '👮‍♂️', '👮‍♀️', '🕵️', '🕵️‍♂️', '🕵️‍♀️', '💂', '💂‍♂️', '💂‍♀️', '🥷', '👷', '👷‍♂️', '👷‍♀️', '🤴', '👸', '👳', '👳‍♂️', '👳‍♀️', '👲', '🧕', '🤵', '🤵‍♂️', '🤵‍♀️', '👰', '👰‍♂️', '👰‍♀️', '🤰', '🤱', '🧑‍🍼', '🎅', '🤶', '🦸', '🦸‍♂️', '🦸‍♀️', '🦹', '🦹‍♂️', '🦹‍♀️', '🧙', '🧙‍♂️', '🧙‍♀️', '🧚', '🧛', '🧜', '🧝', '🧞', '🧟', '💆', '💇', '🚶', '🧍', '🧎', '🏃', '💃', '🕺', '🧖', '🧗', '🏌️', '🏇', '⛷️', '🏂', '🏋️', '🤼', '🤸', '⛹️', '🤺', '🤾', '🏊', '🚣', '🧘']
};

// Special characters
const specialCharacters = {
  'Pfeile': ['→', '←', '↑', '↓', '↔', '↕', '⇒', '⇐', '⇑', '⇓', '➔', '➜', '►', '◄', '▲', '▼'],
  'Mathematik': ['±', '×', '÷', '≠', '≈', '≤', '≥', '∞', '√', '∑', '∏', '∫', 'π', 'Δ', 'α', 'β'],
  'Währung': ['€', '$', '£', '¥', '₹', '₽', '฿', '₿', '¢', '₩'],
  'Satzzeichen': ['•', '·', '–', '—', '…', '«', '»', '„', '"', '†', '‡', '§', '¶', '©', '®', '™'],
  'Griechisch': ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'λ', 'μ', 'π', 'σ', 'φ', 'ω', 'Ω', 'Σ']
};

// Shape templates - resizable like images
const shapes = [
  { id: 'circle', label: 'Kreis', svg: '<svg width="60" height="60" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="none" stroke="#000" stroke-width="2"/></svg>' },
  { id: 'circle-filled', label: 'Kreis gefüllt', svg: '<svg width="60" height="60" viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#FFED00" stroke="#000" stroke-width="2"/></svg>' },
  { id: 'square', label: 'Quadrat', svg: '<svg width="60" height="60" viewBox="0 0 60 60"><rect x="2" y="2" width="56" height="56" fill="none" stroke="#000" stroke-width="2"/></svg>' },
  { id: 'square-filled', label: 'Quadrat gefüllt', svg: '<svg width="60" height="60" viewBox="0 0 60 60"><rect x="2" y="2" width="56" height="56" fill="#238c96" stroke="#000" stroke-width="2"/></svg>' },
  { id: 'triangle', label: 'Dreieck', svg: '<svg width="60" height="60" viewBox="0 0 60 60"><polygon points="30,5 57,55 3,55" fill="none" stroke="#000" stroke-width="2"/></svg>' },
  { id: 'arrow-right', label: 'Pfeil rechts', svg: '<svg width="80" height="40" viewBox="0 0 80 40"><line x1="5" y1="20" x2="60" y2="20" stroke="#000" stroke-width="3"/><polygon points="60,20 50,10 50,30" fill="#000"/></svg>' },
  { id: 'arrow-left', label: 'Pfeil links', svg: '<svg width="80" height="40" viewBox="0 0 80 40"><line x1="20" y1="20" x2="75" y2="20" stroke="#000" stroke-width="3"/><polygon points="20,20 30,10 30,30" fill="#000"/></svg>' },
  { id: 'arrow-double', label: 'Doppelpfeil', svg: '<svg width="80" height="40" viewBox="0 0 80 40"><line x1="20" y1="20" x2="60" y2="20" stroke="#000" stroke-width="3"/><polygon points="20,20 30,10 30,30" fill="#000"/><polygon points="60,20 50,10 50,30" fill="#000"/></svg>' },
  { id: 'star', label: 'Stern', svg: '<svg width="60" height="60" viewBox="0 0 60 60"><polygon points="30,3 36,22 57,22 40,34 47,54 30,42 13,54 20,34 3,22 24,22" fill="#FFED00" stroke="#000" stroke-width="2"/></svg>' },
  { id: 'diamond', label: 'Raute', svg: '<svg width="60" height="60" viewBox="0 0 60 60"><polygon points="30,3 57,30 30,57 3,30" fill="none" stroke="#000" stroke-width="2"/></svg>' },
  { id: 'line-h', label: 'Linie horizontal', svg: '<svg width="100" height="20" viewBox="0 0 100 20"><line x1="5" y1="10" x2="95" y2="10" stroke="#000" stroke-width="3"/></svg>' },
  { id: 'line-v', label: 'Linie vertikal', svg: '<svg width="20" height="100" viewBox="0 0 20 100"><line x1="10" y1="5" x2="10" y2="95" stroke="#000" stroke-width="3"/></svg>' },
];

// Border/Frame styles
const borderStyles = [
  { id: 'simple', label: 'Einfacher Rahmen', style: 'border:1px solid #D4D4D4;padding:12px;margin:8px 0;border-radius:4px;' },
  { id: 'thick', label: 'Dicker Rahmen', style: 'border:3px solid #000;padding:12px;margin:8px 0;border-radius:4px;' },
  { id: 'dashed', label: 'Gestrichelt', style: 'border:2px dashed #7D7D7D;padding:12px;margin:8px 0;border-radius:4px;' },
  { id: 'dotted', label: 'Gepunktet', style: 'border:2px dotted #7D7D7D;padding:12px;margin:8px 0;border-radius:4px;' },
  { id: 'double', label: 'Doppelt', style: 'border:4px double #000;padding:12px;margin:8px 0;border-radius:4px;' },
  { id: 'yellow', label: 'Gelb (Kärcher)', style: 'border:2px solid #FFED00;padding:12px;margin:8px 0;border-radius:4px;background:#FFFEF0;' },
  { id: 'teal', label: 'Türkis', style: 'border:2px solid #238c96;padding:12px;margin:8px 0;border-radius:4px;background:#f0fafb;' },
  { id: 'green', label: 'Grün', style: 'border:2px solid #4b8969;padding:12px;margin:8px 0;border-radius:4px;background:#f0f9f4;' },
  { id: 'shadow', label: 'Mit Schatten', style: 'border:1px solid #D4D4D4;padding:12px;margin:8px 0;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.1);' },
  { id: 'left-accent', label: 'Akzent links', style: 'border-left:4px solid #FFED00;padding:12px;margin:8px 0;background:#F7F7F6;' },
];

// Chart types for the modal
const chartTypes = [
  { id: 'bar', label: 'Balkendiagramm', icon: '📊' },
  { id: 'progress', label: 'Fortschrittsbalken', icon: '📈' },
  { id: 'pie', label: 'Kreisdiagramm', icon: '🥧' },
  { id: 'donut', label: 'Donut-Diagramm', icon: '🍩' },
];

const chartColors = ['#FFED00', '#238c96', '#4b8969', '#b1b0a1', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899'];

// Common equations
const equations = [
  { label: 'Bruch', tex: 'a/b', display: '<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;"><span style="border-bottom:1px solid #000;padding:0 4px;">a</span><span style="padding:0 4px;">b</span></span>' },
  { label: 'Quadratwurzel', tex: '√x', display: '√x' },
  { label: 'Potenz', tex: 'x²', display: 'x²' },
  { label: 'Index', tex: 'xₙ', display: 'x<sub>n</sub>' },
  { label: 'Summe', tex: 'Σ', display: '∑' },
  { label: 'Integral', tex: '∫', display: '∫' },
  { label: 'Unendlich', tex: '∞', display: '∞' },
  { label: 'Pi', tex: 'π', display: 'π' },
  { label: 'Alpha', tex: 'α', display: 'α' },
  { label: 'Beta', tex: 'β', display: 'β' },
  { label: 'Delta', tex: 'Δ', display: 'Δ' },
  { label: 'Theta', tex: 'θ', display: 'θ' },
  { label: 'Ungleich', tex: '≠', display: '≠' },
  { label: 'Ungefähr', tex: '≈', display: '≈' },
  { label: 'Kleiner gleich', tex: '≤', display: '≤' },
  { label: 'Größer gleich', tex: '≥', display: '≥' },
];

export default function InsertMenu({ onInsert }) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showCharPicker, setShowCharPicker] = useState(false);
  const [showShapePicker, setShowShapePicker] = useState(false);
  const [showShapeEditor, setShowShapeEditor] = useState(false);
  const [showChartModal, setShowChartModal] = useState(false);
  const [showEquationPicker, setShowEquationPicker] = useState(false);
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [showBorderPicker, setShowBorderPicker] = useState(false);
  const [customEquation, setCustomEquation] = useState('');
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  
  // Chart modal state
  const [chartType, setChartType] = useState('bar');
  const [chartTitle, setChartTitle] = useState('');
  const [chartData, setChartData] = useState([
    { label: 'Element A', value: 75 },
    { label: 'Element B', value: 50 },
    { label: 'Element C', value: 90 },
  ]);

  const insertEmoji = (emoji) => {
    onInsert(emoji);
    setShowEmojiPicker(false);
  };

  const insertChar = (char) => {
    onInsert(char);
    setShowCharPicker(false);
  };

  const insertShape = (shape) => {
    // Insert SVG as resizable image using data URI
    const svgBase64 = window.btoa(unescape(encodeURIComponent(shape.svg)));
    const html = `<img src="data:image/svg+xml;base64,${svgBase64}" style="width:80px;height:auto;margin:4px;border-radius:2px;" />&nbsp;`;
    onInsert(html);
    setShowShapePicker(false);
  };

  const insertBorder = (border) => {
    const html = `<div style="${border.style}"><p>Text hier eingeben...</p></div><p></p>`;
    onInsert(html);
    setShowBorderPicker(false);
  };

  const insertTable = () => {
    let tableHtml = `<table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:13px;">`;
    tableHtml += `<thead><tr style="background:#FFED00;">`;
    for (let c = 0; c < tableCols; c++) {
      tableHtml += `<th style="border:1px solid #D4D4D4;padding:8px;text-align:left;">Spalte ${c + 1}</th>`;
    }
    tableHtml += `</tr></thead><tbody>`;
    for (let r = 0; r < tableRows - 1; r++) {
      tableHtml += `<tr${r % 2 === 1 ? ' style="background:#F7F7F6;"' : ''}>`;
      for (let c = 0; c < tableCols; c++) {
        tableHtml += `<td style="border:1px solid #D4D4D4;padding:8px;"></td>`;
      }
      tableHtml += `</tr>`;
    }
    tableHtml += `</tbody></table><p></p>`;
    onInsert(tableHtml);
    setShowTablePicker(false);
  };

  const addChartDataRow = () => {
    setChartData([...chartData, { label: `Element ${chartData.length + 1}`, value: 50 }]);
  };

  const removeChartDataRow = (index) => {
    if (chartData.length > 1) {
      setChartData(chartData.filter((_, i) => i !== index));
    }
  };

  const updateChartData = (index, field, value) => {
    const newData = [...chartData];
    newData[index][field] = field === 'value' ? Math.min(100, Math.max(0, parseInt(value) || 0)) : value;
    setChartData(newData);
  };

  const insertChart = () => {
    const maxValue = Math.max(...chartData.map(d => d.value), 1);
    const total = chartData.reduce((sum, d) => sum + d.value, 0);

    // Generate SVG for pie/donut charts
    const generatePieChart = (isDonut = false) => {
      const size = 200;
      const center = size / 2;
      const radius = 80;
      const innerRadius = isDonut ? 50 : 0;
      
      let currentAngle = -90; // Start from top
      let paths = '';
      
      chartData.forEach((d, i) => {
        const percentage = d.value / total;
        const angle = percentage * 360;
        const endAngle = currentAngle + angle;
        
        const startRad = (currentAngle * Math.PI) / 180;
        const endRad = (endAngle * Math.PI) / 180;
        
        const x1 = center + radius * Math.cos(startRad);
        const y1 = center + radius * Math.sin(startRad);
        const x2 = center + radius * Math.cos(endRad);
        const y2 = center + radius * Math.sin(endRad);
        
        const largeArc = angle > 180 ? 1 : 0;
        
        if (isDonut) {
          const ix1 = center + innerRadius * Math.cos(startRad);
          const iy1 = center + innerRadius * Math.sin(startRad);
          const ix2 = center + innerRadius * Math.cos(endRad);
          const iy2 = center + innerRadius * Math.sin(endRad);
          
          paths += `<path d="M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix1} ${iy1} Z" fill="${chartColors[i % chartColors.length]}"/>`;
        } else {
          paths += `<path d="M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z" fill="${chartColors[i % chartColors.length]}"/>`;
        }
        
        currentAngle = endAngle;
      });
      
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${paths}</svg>`;
    };

    // Create chart data for draggable insertion
    if (chartType === 'pie' || chartType === 'donut') {
      const svgContent = generatePieChart(chartType === 'donut');
      const legendHtml = chartData.map((d, i) => 
        `<div style="display:flex;align-items:center;gap:6px;font-size:11px;"><div style="width:12px;height:12px;border-radius:2px;background:${chartColors[i % chartColors.length]};"></div><span>${d.label}: ${d.value} (${Math.round(d.value / total * 100)}%)</span></div>`
      ).join('');
      
      const shapeData = {
        svg: svgContent,
        width: 200,
        height: 200,
        originalWidth: 200,
        originalHeight: 200,
        text: '',
        textColor: '#000000',
        isChart: true,
        chartTitle: chartTitle || (chartType === 'pie' ? 'Kreisdiagramm' : 'Donut-Diagramm'),
        legend: legendHtml
      };
      
      const html = `<div data-draggable-shape='${JSON.stringify(shapeData)}'></div>`;
      onInsert(html);
    } else {
      let html = '';
      
      if (chartType === 'bar') {
        html = `<div style="border:1px solid #D4D4D4;border-radius:8px;padding:16px;margin:12px 0;background:#F7F7F6;">
<p style="font-weight:600;margin:0 0 12px 0;">📊 ${chartTitle || 'Balkendiagramm'}</p>
<div style="display:flex;align-items:end;gap:8px;height:120px;padding:8px 0;">
${chartData.map((d, i) => `<div style="display:flex;flex-direction:column;align-items:center;flex:1;">
<div style="background:${chartColors[i % chartColors.length]};width:100%;height:${(d.value / maxValue) * 100}%;border-radius:4px 4px 0 0;min-height:4px;"></div>
<span style="font-size:10px;color:#7D7D7D;margin-top:4px;text-align:center;">${d.label}</span>
<span style="font-size:11px;font-weight:600;">${d.value}</span>
</div>`).join('')}
</div>
</div>`;
      } else if (chartType === 'progress') {
        html = `<div style="border:1px solid #D4D4D4;border-radius:8px;padding:16px;margin:12px 0;background:#F7F7F6;">
<p style="font-weight:600;margin:0 0 12px 0;">📈 ${chartTitle || 'Fortschritt'}</p>
${chartData.map((d, i) => `<div style="margin-bottom:8px;">
<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;"><span>${d.label}</span><span>${d.value}%</span></div>
<div style="background:#E8E7E3;height:8px;border-radius:4px;"><div style="background:${chartColors[i % chartColors.length]};height:100%;width:${d.value}%;border-radius:4px;"></div></div>
</div>`).join('')}
</div>`;
      }
      
      onInsert(html + '<p></p>');
    }
    setShowChartModal(false);
    setChartTitle('');
    setChartData([
      { label: 'Element A', value: 75 },
      { label: 'Element B', value: 50 },
      { label: 'Element C', value: 90 },
    ]);
  };

  const insertEquation = (eq) => {
    const html = `<span style="font-family:'Times New Roman',serif;font-style:italic;background:#f3f4f6;padding:2px 6px;border-radius:4px;margin:0 2px;">${eq.display || eq}</span>`;
    onInsert(html);
    setShowEquationPicker(false);
  };

  const insertCustomEquation = () => {
    if (customEquation.trim()) {
      const html = `<span style="font-family:'Times New Roman',serif;font-style:italic;background:#f3f4f6;padding:2px 6px;border-radius:4px;margin:0 2px;">${customEquation}</span>`;
      onInsert(html);
      setCustomEquation('');
      setShowEquationPicker(false);
    }
  };

  return (
    <div className="flex items-center gap-0.5">
      {/* Emoji Picker */}
      <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
        <PopoverTrigger asChild>
          <button className="toolbar-btn" title="Emoji einfügen">
            <Smile className="w-4 h-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-2">
          <Tabs defaultValue="Häufig">
            <TabsList className="w-full flex-wrap h-auto mb-2">
              {Object.keys(emojiCategories).map(cat => (
                <TabsTrigger key={cat} value={cat} className="text-xs px-2 py-1">
                  {cat}
                </TabsTrigger>
              ))}
            </TabsList>
            {Object.entries(emojiCategories).map(([cat, emojis]) => (
              <TabsContent key={cat} value={cat} className="mt-0">
                <div className="grid grid-cols-8 gap-1">
                  {emojis.map((emoji, i) => (
                    <button
                      key={i}
                      onClick={() => insertEmoji(emoji)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-[#FFED00]/30 rounded text-lg"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </PopoverContent>
      </Popover>

      {/* Special Characters */}
      <Popover open={showCharPicker} onOpenChange={setShowCharPicker}>
        <PopoverTrigger asChild>
          <button className="toolbar-btn" title="Sonderzeichen einfügen">
            <Hash className="w-4 h-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-2">
          <Tabs defaultValue="Pfeile">
            <TabsList className="w-full flex-wrap h-auto mb-2">
              {Object.keys(specialCharacters).map(cat => (
                <TabsTrigger key={cat} value={cat} className="text-xs px-2 py-1">
                  {cat}
                </TabsTrigger>
              ))}
            </TabsList>
            {Object.entries(specialCharacters).map(([cat, chars]) => (
              <TabsContent key={cat} value={cat} className="mt-0">
                <div className="grid grid-cols-8 gap-1">
                  {chars.map((char, i) => (
                    <button
                      key={i}
                      onClick={() => insertChar(char)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-[#FFED00]/30 rounded text-lg font-mono"
                    >
                      {char}
                    </button>
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </PopoverContent>
      </Popover>

      {/* Quick Shapes */}
      <Popover open={showShapePicker} onOpenChange={setShowShapePicker}>
        <PopoverTrigger asChild>
          <button className="toolbar-btn" title="Schnelle Form einfügen">
            <Shapes className="w-4 h-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-3">
          <p className="text-xs font-medium text-[#7D7D7D] mb-2">Schnelle Formen</p>
          <div className="grid grid-cols-6 gap-2">
            {shapes.map(shape => (
              <button
                key={shape.id}
                onClick={() => insertShape(shape)}
                className="p-2 border border-[#D4D4D4] rounded hover:bg-[#FFED00]/20 hover:border-[#FFED00] flex items-center justify-center"
                title={shape.label}
                dangerouslySetInnerHTML={{ __html: shape.svg.replace(/width="[^"]*"/, 'width="28"').replace(/height="[^"]*"/, 'height="28"') }}
              />
            ))}
          </div>
          <p className="text-xs text-[#9A9A9A] mt-2">Einfache Formen - skalierbar wie Bilder.</p>
        </PopoverContent>
      </Popover>

      {/* Shape Editor (PowerPoint-like) */}
      <button 
        onClick={() => setShowShapeEditor(true)}
        className="toolbar-btn" 
        title="Formen-Editor (wie PowerPoint)"
      >
        <PenTool className="w-4 h-4" />
      </button>

      <ShapeEditor 
        isOpen={showShapeEditor}
        onClose={() => setShowShapeEditor(false)}
        onInsert={onInsert}
      />

      {/* Tables */}
      <Popover open={showTablePicker} onOpenChange={setShowTablePicker}>
        <PopoverTrigger asChild>
          <button className="toolbar-btn" title="Tabelle einfügen">
            <Table className="w-4 h-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-3">
          <p className="text-xs font-medium text-[#7D7D7D] mb-2">Tabelle einfügen</p>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Label className="text-xs w-16">Zeilen:</Label>
              <Input 
                type="number" 
                min="1" 
                max="20" 
                value={tableRows} 
                onChange={(e) => setTableRows(parseInt(e.target.value) || 1)}
                className="h-8 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs w-16">Spalten:</Label>
              <Input 
                type="number" 
                min="1" 
                max="10" 
                value={tableCols} 
                onChange={(e) => setTableCols(parseInt(e.target.value) || 1)}
                className="h-8 text-sm"
              />
            </div>
            <Button 
              onClick={insertTable}
              className="w-full bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80 h-8 text-sm"
            >
              Tabelle einfügen
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      {/* Borders/Frames */}
      <Popover open={showBorderPicker} onOpenChange={setShowBorderPicker}>
        <PopoverTrigger asChild>
          <button className="toolbar-btn" title="Rahmen einfügen">
            <BoxSelect className="w-4 h-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-56 p-3">
          <p className="text-xs font-medium text-[#7D7D7D] mb-2">Rahmen</p>
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {borderStyles.map(border => (
              <button
                key={border.id}
                onClick={() => insertBorder(border)}
                className="w-full p-2 text-left text-xs border border-[#D4D4D4] rounded hover:bg-[#FFED00]/20 hover:border-[#FFED00]"
              >
                <div style={{ ...Object.fromEntries(border.style.split(';').filter(s => s.trim()).map(s => { const [k,v] = s.split(':'); return [k.trim().replace(/-([a-z])/g, (g) => g[1].toUpperCase()), v.trim()]; })), padding: '4px', margin: 0 }}>
                  {border.label}
                </div>
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {/* Charts/Diagrams - Opens Modal */}
      <button 
        onClick={() => setShowChartModal(true)}
        className="toolbar-btn" 
        title="Diagramm einfügen"
      >
        <PieChart className="w-4 h-4" />
      </button>

      {/* Chart Modal */}
      <Dialog open={showChartModal} onOpenChange={setShowChartModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Diagramm erstellen</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Chart Type */}
            <div className="space-y-2">
              <Label>Diagrammtyp</Label>
              <div className="flex gap-2">
                {chartTypes.map(type => (
                  <button
                    key={type.id}
                    onClick={() => setChartType(type.id)}
                    className={`flex-1 p-3 border rounded-lg text-center ${
                      chartType === type.id 
                        ? 'border-[#FFED00] bg-[#FFED00]/20' 
                        : 'border-[#D4D4D4] hover:border-[#FFED00]/50'
                    }`}
                  >
                    <span className="text-xl">{type.icon}</span>
                    <p className="text-xs mt-1">{type.label}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Chart Title */}
            <div className="space-y-2">
              <Label>Titel (optional)</Label>
              <Input
                value={chartTitle}
                onChange={(e) => setChartTitle(e.target.value)}
                placeholder="z.B. Umsatz Q1 2024"
              />
            </div>

            {/* Data Entries */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Daten</Label>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={addChartDataRow}
                  className="h-7 text-xs"
                >
                  <Plus className="w-3 h-3 mr-1" /> Hinzufügen
                </Button>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {chartData.map((item, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div 
                      className="w-4 h-4 rounded flex-shrink-0" 
                      style={{ backgroundColor: chartColors[index % chartColors.length] }}
                    />
                    <Input
                      value={item.label}
                      onChange={(e) => updateChartData(index, 'label', e.target.value)}
                      placeholder="Bezeichnung"
                      className="h-8 text-sm flex-1"
                    />
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={item.value}
                      onChange={(e) => updateChartData(index, 'value', e.target.value)}
                      className="h-8 text-sm w-20"
                    />
                    <span className="text-xs text-[#7D7D7D] w-4">{chartType === 'progress' ? '%' : ''}</span>
                    <button
                      onClick={() => removeChartDataRow(index)}
                      className="p-1 text-[#9A9A9A] hover:text-[#ef4444]"
                      disabled={chartData.length <= 1}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="border border-[#D4D4D4] rounded-lg p-3 bg-[#F7F7F6]">
              <p className="text-xs text-[#7D7D7D] mb-2">Vorschau:</p>
              {chartType === 'bar' && (
                <div className="flex items-end gap-2 h-16">
                  {chartData.map((d, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center">
                      <div 
                        style={{ 
                          backgroundColor: chartColors[i % chartColors.length],
                          height: `${(d.value / Math.max(...chartData.map(x => x.value), 1)) * 100}%`,
                          minHeight: '4px'
                        }}
                        className="w-full rounded-t"
                      />
                      <span className="text-[10px] mt-1 truncate w-full text-center">{d.label}</span>
                    </div>
                  ))}
                </div>
              )}
              {chartType === 'progress' && (
                <div className="space-y-2">
                  {chartData.slice(0, 3).map((d, i) => (
                    <div key={i}>
                      <div className="flex justify-between text-[10px] mb-1">
                        <span>{d.label}</span>
                        <span>{d.value}%</span>
                      </div>
                      <div className="h-2 bg-[#E8E7E3] rounded">
                        <div 
                          className="h-full rounded" 
                          style={{ 
                            width: `${d.value}%`,
                            backgroundColor: chartColors[i % chartColors.length]
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  {chartData.length > 3 && <p className="text-[10px] text-[#9A9A9A]">+{chartData.length - 3} weitere...</p>}
                </div>
              )}
              {(chartType === 'pie' || chartType === 'donut') && (
                <div className="flex items-center gap-4">
                  <div className="relative w-16 h-16">
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      {(() => {
                        const total = chartData.reduce((sum, d) => sum + d.value, 0);
                        let currentAngle = -90;
                        return chartData.map((d, i) => {
                          const percentage = d.value / total;
                          const angle = percentage * 360;
                          const endAngle = currentAngle + angle;
                          const startRad = (currentAngle * Math.PI) / 180;
                          const endRad = (endAngle * Math.PI) / 180;
                          const radius = 40;
                          const innerRadius = chartType === 'donut' ? 25 : 0;
                          const x1 = 50 + radius * Math.cos(startRad);
                          const y1 = 50 + radius * Math.sin(startRad);
                          const x2 = 50 + radius * Math.cos(endRad);
                          const y2 = 50 + radius * Math.sin(endRad);
                          const largeArc = angle > 180 ? 1 : 0;
                          currentAngle = endAngle;

                          if (chartType === 'donut') {
                            const ix1 = 50 + innerRadius * Math.cos(startRad);
                            const iy1 = 50 + innerRadius * Math.sin(startRad);
                            const ix2 = 50 + innerRadius * Math.cos(endRad);
                            const iy2 = 50 + innerRadius * Math.sin(endRad);
                            return <path key={i} d={`M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix1} ${iy1} Z`} fill={chartColors[i % chartColors.length]} />;
                          }
                          return <path key={i} d={`M 50 50 L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`} fill={chartColors[i % chartColors.length]} />;
                        });
                      })()}
                    </svg>
                  </div>
                  <div className="flex-1 space-y-1">
                    {chartData.slice(0, 3).map((d, i) => (
                      <div key={i} className="flex items-center gap-1 text-[10px]">
                        <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: chartColors[i % chartColors.length] }} />
                        <span className="truncate">{d.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowChartModal(false)}>
              Abbrechen
            </Button>
            <Button 
              onClick={insertChart}
              className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
            >
              Diagramm einfügen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Equations */}
      <Dialog open={showEquationPicker} onOpenChange={setShowEquationPicker}>
        <button 
          onClick={() => setShowEquationPicker(true)}
          className="toolbar-btn" 
          title="Gleichung einfügen"
        >
          <span className="text-sm font-serif italic">∑</span>
        </button>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Gleichung einfügen</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-xs text-[#7D7D7D]">Häufige Symbole</Label>
              <div className="grid grid-cols-8 gap-1 mt-2">
                {equations.map((eq, i) => (
                  <button
                    key={i}
                    onClick={() => insertEquation(eq)}
                    className="w-9 h-9 flex items-center justify-center border border-[#D4D4D4] rounded hover:bg-[#FFED00]/20 hover:border-[#FFED00] font-serif text-lg"
                    title={eq.label}
                    dangerouslySetInnerHTML={{ __html: eq.display }}
                  />
                ))}
              </div>
            </div>
            <div>
              <Label>Eigene Gleichung eingeben</Label>
              <div className="flex gap-2 mt-2">
                <Input
                  value={customEquation}
                  onChange={(e) => setCustomEquation(e.target.value)}
                  placeholder="z.B. E = mc²"
                  className="font-serif"
                />
                <Button 
                  onClick={insertCustomEquation}
                  disabled={!customEquation.trim()}
                  className="bg-[#FFED00] text-[#000000] hover:bg-[#FFED00]/80"
                >
                  Einfügen
                </Button>
              </div>
              <p className="text-xs text-[#9A9A9A] mt-1">
                Verwenden Sie Unicode-Zeichen wie ², ³, ₁, ₂, √, ∑, ∫, π, etc.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}