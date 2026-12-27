import React, { useCallback, useEffect, useRef, useState } from 'react';
import { postJSON, requestJSON } from './api';
import { getPriceChanges } from './utils/marketMath';
import AuthScreen from './components/AuthScreen';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import DashboardTab from './components/DashboardTab';
import DatasetAnalysis from './components/DatasetAnalysis';
import AnalysisTab from './components/AnalysisTab';
import PredictionHistory from './components/PredictionHistory';
import ForecastPanel from './components/ForecastPanel';
import Footer from './components/Footer';

const BITCOIN = { name: 'Bitcoin', symbol: 'BTC-USD', rank: 1 };

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const sessionCheck = useRef(null);
  const [authView, setAuthView] = useState(() => {
    const path = window.location.pathname.toLowerCase();
    if (path === '/login') return 'login';
    if (path === '/signup') return 'signup';
    return null;
  });
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [anchor, setAnchor] = useState(null);
  const [histData, setHistData] = useState([]);
  const [historyError, setHistoryError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const [model, setModel] = useState('Ridge');
  const [multiplier, setMultiplier] = useState(1);
  const [forecastRun, setForecastRun] = useState(0);
  const [forecast, setForecast] = useState(null);
  const [forecastBusy, setForecastBusy] = useState(true);
  const [forecastError, setForecastError] = useState('');
  const [metrics, setMetrics] = useState(null);
  const [metricsError, setMetricsError] = useState('');
  const updateAccount = useCallback((user) => {
    sessionCheck.current?.abort();
    setAuthUser(user);
  }, []);
  const clearAccount = useCallback(() => updateAccount(null), [updateAccount]);

  useEffect(() => {
    function checkSession() {
      sessionCheck.current?.abort();
      const controller = new AbortController();
      sessionCheck.current = controller;
      requestJSON('/api/auth/session', { signal: controller.signal })
        .then((data) => {
          if (!controller.signal.aborted) setAuthUser(data.authenticated ? data.user : null);
        })
        .catch(() => {
          if (!controller.signal.aborted) setAuthUser(null);
        });
    }
    checkSession();
    window.addEventListener('focus', checkSession);
    return () => {
      sessionCheck.current?.abort();
      window.removeEventListener('focus', checkSession);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    requestJSON('/api/metrics', { signal: controller.signal })
      .then(setMetrics)
      .catch((error) => {
        if (!controller.signal.aborted) setMetricsError(error.message);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setForecastBusy(true);
    setForecastError('');
    setForecast(null);
    const timer = setTimeout(async () => {
      try {
        const result = await requestJSON('/api/predict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, volatility_multiplier: multiplier }),
          signal: controller.signal,
        });
        if (model === 'LSTM' && result.all_model_prices.LSTM == null) {
          throw new Error('LSTM is unavailable. Select another forecasting model.');
        }
        if (!controller.signal.aborted) setForecast(result);
      } catch (error) {
        if (!controller.signal.aborted) setForecastError(error.message);
      } finally {
        if (!controller.signal.aborted) setForecastBusy(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [model, multiplier, forecastRun]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const controller = new AbortController();
    requestJSON('/api/history?limit=1800&include_ohlcv=1', { signal: controller.signal })
      .then(({ dates, open, high, low, close, volume }) => {
        if (!dates.length) throw new Error('The historical dataset is empty.');
        setHistData(dates.map((date, i) => ({
          date, open: open[i], high: high[i], low: low[i], close: close[i], volume: volume[i],
        })));
      })
      .catch((error) => {
        if (!controller.signal.aborted) setHistoryError(error.message);
      });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (!anchor) return;
    const section = document.getElementById(anchor);
    if (section) {
      section.scrollIntoView({ behavior: 'smooth' });
      setAnchor(null);
    }
  }, [anchor, activeTab, histData]);

  const navigate = (section, tab) => {
    setActiveTab(tab);
    setAnchor(section);
  };
  const selectTab = (tab) => {
    setAnchor(null);
    setActiveTab(tab);
  };
  const prices = histData.length ? getPriceChanges(histData) : null;
  const runForecast = () => setForecastRun((value) => value + 1);
  const currentForecast = forecast?.selected_model === model && forecast.volatility_multiplier === multiplier
    ? forecast : null;
  const toggleTheme = () => setDarkMode((value) => !value);

  const openAuth = (nextMode) => {
    setAuthView(nextMode);
    if (window.location.pathname !== `/${nextMode}`) {
      window.history.pushState(null, '', `/${nextMode}`);
    }
  };

  const closeAuth = () => {
    setAuthView(null);
    if (window.location.pathname === '/login' || window.location.pathname === '/signup') {
      window.history.pushState(null, '', '/');
    }
  };

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname.toLowerCase();
      if (path === '/login') setAuthView('login');
      else if (path === '/signup') setAuthView('signup');
      else setAuthView(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError('');
    try {
      await postJSON('/api/auth/logout', {});
      updateAccount(null);
    } catch (error) {
      setLogoutError(error.message);
    } finally {
      setLoggingOut(false);
    }
  }

  if (authView) {
    return (
      <AuthScreen
        mode={authView}
        onSwitchMode={openAuth}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onBack={closeAuth}
        onAuthenticated={(user) => {
          updateAccount(user);
          setActiveTab('dashboard');
          closeAuth();
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} activeTab={activeTab} onSelectTab={selectTab} onScrollTo={navigate}
        darkMode={darkMode} onToggleTheme={toggleTheme} />
      <main className="app-main">
        <Topbar sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen((value) => !value)} coin={BITCOIN} prices={prices} activeTab={activeTab}
          onSelectTab={selectTab} darkMode={darkMode} onToggleTheme={toggleTheme}
          user={authUser} onOpenAuth={openAuth} onLogout={handleLogout} loggingOut={loggingOut} />
        <div className="workspace-body">
          {logoutError && <div className="nq-alert nq-alert-warning" role="alert">Could not log out. {logoutError}</div>}
          {historyError && (
            <div className="nq-alert nq-alert-warning" role="alert">
              Could not load BTC-USD history. {historyError}{' '}
              <button className="nq-btn-outline" type="button" onClick={() => {
                setHistoryError('');
                setAttempt((value) => value + 1);
              }}>Retry</button>
            </div>
          )}
          {!historyError && !prices && <div className="nq-alert nq-alert-info" role="status">Loading BTC-USD history…</div>}
          <div key={activeTab} className="nq-page-transition">
          {activeTab === 'dashboard' && prices && (
            <DashboardTab selectedCoin={BITCOIN} histData={histData} forecast={currentForecast}
              onMetrics={() => navigate('section-metrics', 'dashboard')}
              onPredict={() => { navigate('section-lstm', 'dashboard'); runForecast(); }}>
              <ForecastPanel model={model} setModel={setModel} multiplier={multiplier}
                setMultiplier={setMultiplier} forecast={currentForecast} onRun={runForecast}
                busy={forecastBusy} error={forecastError} metrics={metrics} metricsError={metricsError} />
              {authUser && !loggingOut ? (
                <PredictionHistory key={authUser.email} forecast={currentForecast}
                  onSessionExpired={clearAccount} />
              ) : (
                <section id="section-history" className="nq-card">
                  <h2 className="nq-card-title">Prediction History</h2>
                  {loggingOut ? <p role="status">Signing out…</p> : (
                    <>
                      <p className="nq-card-sub">Log in to save forecasts and see your prediction history.</p>
                      <button type="button" className="nq-btn" onClick={() => openAuth('login')}>Log in</button>
                    </>
                  )}
                </section>
              )}
            </DashboardTab>
          )}
          {activeTab === 'analysis' && (
            <div id="section-analysis" className="az-view">
              <DatasetAnalysis />
              <details id="section-methodology" className="az-card">
                <summary className="az-title">Analysis &amp; Features</summary>
                <p>The models estimate the next daily log return and convert it to USD using the latest close.</p>
                <p>The 16 inputs use returns, intraday ranges, volume change, moving-average ratios, rolling volatility and lagged returns.</p>
                <p>The volatility multiplier scales the standardized 21-day volatility feature for the tabular models. The LSTM uses the seven rows preceding the forecast origin. The displayed scenario volatility multiplies raw volatility.</p>
                <p>Reliability combines the dispersion of model log returns and effective 21-day volatility. High requires dispersion below 0.004 and volatility below 3.5%. Moderate applies below 0.012 and 6% when High does not apply. All other scenarios are Low.</p>
                <p>The ensemble averages predicted prices using inverse validation RMSE weights. The range uses a model-specific validation error quantile scaled by 21-day volatility. Coverage is measured on held-out dates and may vary over time.</p>
              </details>
              {prices && <AnalysisTab selectedCoin={BITCOIN} histData={histData} />}
            </div>
          )}
          </div>
        </div>
        <Footer navigate={navigate} />
      </main>
    </div>
  );
}
