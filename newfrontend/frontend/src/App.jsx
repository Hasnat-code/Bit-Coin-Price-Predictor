import React, { useEffect, useMemo, useState } from 'react';
import { COINS_DATA, getTopGainers, getTopLosers } from './data/coinsData';
import { generateHistoricalOHLCV } from './utils/marketMath';
import {
  clearPredictionHistory,
  logPrediction,
  readPredictionHistory,
} from './utils/storage';
import LoginPage from './components/LoginPage';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import DashboardTab from './components/DashboardTab';
import AnalysisTab from './components/AnalysisTab';
import Footer from './components/Footer';

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [username, setUsername] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCoin, setSelectedCoin] = useState(COINS_DATA[0]);
  const [activeTab, setActiveTab] = useState('dashboard');

  const [totalPreds, setTotalPreds] = useState(0);
  const [correctPreds, setCorrectPreds] = useState(0);
  const [recentStack, setRecentStack] = useState([]);
  const [predResult, setPredResult] = useState(null);
  const [valResult, setValResult] = useState(null);
  const [historyText, setHistoryText] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const histData = useMemo(() => generateHistoricalOHLCV(selectedCoin), [selectedCoin]);
  const gainers = useMemo(() => getTopGainers(COINS_DATA, 5), []);
  const losers = useMemo(() => getTopLosers(COINS_DATA, 5), []);

  const handleLoginSuccess = (user) => {
    setUsername(user);
    setLoggedIn(true);
    setHistoryText(readPredictionHistory(user));
    setPredResult(null);
    setValResult(null);
  };

  const handleLogout = () => {
    setLoggedIn(false);
    setUsername('');
    setPredResult(null);
    setValResult(null);
  };

  const handleSelectCoin = (coin) => {
    setSelectedCoin(coin);
    setPredResult(null);
    setValResult(null);
  };

  const handlePredictionRun = (price) => {
    setTotalPreds((prev) => prev + 1);
    setRecentStack((prev) => [...prev, price]);
    setPredResult(price);
    const updated = logPrediction(username, selectedCoin.symbol, price);
    setHistoryText(updated);
  };

  const handleValidationRun = (result) => {
    setValResult(result);
    if (result && result.compRows && result.compRows.length > 0) {
      const withinFive = result.compRows.filter((r) => r.MAPE < 5).length;
      setCorrectPreds(withinFive);
    }
  };

  const handleClearHistory = () => {
    const ok = clearPredictionHistory(username);
    if (ok) {
      setHistoryText('');
      setValResult(null);
    }
    return ok;
  };

  const scrollToSection = (sectionId, targetTab = null) => {
    if (targetTab && targetTab !== activeTab) {
      setActiveTab(targetTab);
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (!loggedIn) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onScrollTo={scrollToSection}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
        onLogout={handleLogout}
      />

      <main className="app-main">
        <Topbar
          coins={COINS_DATA}
          selectedCoin={selectedCoin}
          onSelectCoin={handleSelectCoin}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeTab={activeTab}
          username={username}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onLogout={handleLogout}
        />

        <div className="workspace-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div className="nq-tabs-list" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'dashboard'}
                className={`nq-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
                onClick={() => setActiveTab('dashboard')}
              >
                📊 Dashboard
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'analysis'}
                className={`nq-tab-btn ${activeTab === 'analysis' ? 'active' : ''}`}
                onClick={() => setActiveTab('analysis')}
              >
                🔬 Analysis
              </button>
            </div>
          </div>

          {activeTab === 'dashboard' ? (
            <DashboardTab
              coins={COINS_DATA}
              selectedCoin={selectedCoin}
              onSelectCoin={handleSelectCoin}
              gainers={gainers}
              losers={losers}
              histData={histData}
              totalPreds={totalPreds}
              correctPreds={correctPreds}
              recentStack={recentStack}
              predResult={predResult}
              valResult={valResult}
              historyText={historyText}
              username={username}
              onPredictionRun={handlePredictionRun}
              onValidationRun={handleValidationRun}
              onClearHistory={handleClearHistory}
            />
          ) : (
            <AnalysisTab selectedCoin={selectedCoin} histData={histData} />
          )}
        </div>

        <Footer />
      </main>
    </div>
  );
}
