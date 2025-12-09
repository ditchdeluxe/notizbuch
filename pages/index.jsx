import Layout from "./Layout.jsx";

import Dashboard from "./Dashboard";

import Editor from "./Editor";

import Tasks from "./Tasks";

import UserManagement from "./UserManagement";

import Templates from "./Templates";

import TimeTracking from "./TimeTracking";

import NfcClock from "./NfcClock";

import TraineePlanning from "./TraineePlanning";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Dashboard: Dashboard,
    
    Editor: Editor,
    
    Tasks: Tasks,
    
    UserManagement: UserManagement,
    
    Templates: Templates,
    
    TimeTracking: TimeTracking,
    
    NfcClock: NfcClock,
    
    TraineePlanning: TraineePlanning,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Dashboard />} />
                
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
                <Route path="/Editor" element={<Editor />} />
                
                <Route path="/Tasks" element={<Tasks />} />
                
                <Route path="/UserManagement" element={<UserManagement />} />
                
                <Route path="/Templates" element={<Templates />} />
                
                <Route path="/TimeTracking" element={<TimeTracking />} />
                
                <Route path="/NfcClock" element={<NfcClock />} />
                
                <Route path="/TraineePlanning" element={<TraineePlanning />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}