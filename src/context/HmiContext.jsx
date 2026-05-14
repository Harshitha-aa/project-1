import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

const HmiContext = createContext();

export const useHmi = () => useContext(HmiContext);

export const HmiProvider = ({ children }) => {
  const [simulationMode, setSimulationMode] = useState(false);
  const [theme, setTheme] = useState('standard'); // 'standard' or 'high-contrast'
  
  // Playback state
  const [history, setHistory] = useState([]);
  const [playbackIndex, setPlaybackIndex] = useState(-1); // -1 means live
  const isPlaybackMode = playbackIndex !== -1;

  const [config, setConfig] = useState({
    factoryType: 'Water Treatment Plant',
    selectedStages: ['Intake', 'Dosing', 'Filtration', 'Disinfection', 'Distribution']
  });

  const [stages, setStages] = useState({
    Intake: {
      status: 'Running',
      mode: 'Auto',
      maintenance: { health: 98, nextService: '14 Days' },
      metrics: { 
        flow: 1250, setpoint: 1200,
        level: 70, lowLimit: 20,
        pumpEfficiency: 94,
        turbidityIn: 4.2,
        valveStatus: 'Open'
      },
      alerts: []
    },
    Dosing: {
      status: 'Running',
      mode: 'Auto',
      maintenance: { health: 85, nextService: '5 Days' },
      metrics: { 
        ph: 7.0, setpoint: 7.1,
        alumLevel: 65,
        polymerLevel: 82,
        mixerSpeed: 450,
        coagulantFlow: 12.5
      },
      alerts: []
    },
    Filtration: {
      status: 'Running',
      mode: 'Remote',
      maintenance: { health: 92, nextService: '22 Days' },
      metrics: { 
        pressure: 0.5, setpoint: 0.45,
        headLoss: 0.12,
        filterRunTime: 18.5,
        backwashStatus: 'Standby',
        activeFilters: 4
      },
      alerts: []
    },
    Disinfection: {
      status: 'Running',
      mode: 'Auto',
      maintenance: { health: 78, nextService: '2 Days' },
      metrics: { 
        chlorine: 0.35, setpoint: 0.38,
        uv: 'Active',
        uvIntensity: 98,
        contactTime: 22,
        gasPressure: 4.8
      },
      alerts: []
    },
    Distribution: {
      status: 'Running',
      mode: 'Auto',
      maintenance: { health: 95, nextService: '30 Days' },
      metrics: { 
        pressure: 5.5, setpoint: 5.5,
        pumpHz: 48.5,
        reservoirLevel: 88,
        dailyTotal: 1.8,
        demand: 'Normal'
      },
      alerts: []
    }
  });

  const [goldenMetrics, setGoldenMetrics] = useState({
    chlorine: 0.35,
    turbidity: 0.15
  });

  const [activeAlarms, setActiveAlarms] = useState([]);

  // Initial Mock History for visual readiness
  useEffect(() => {
    const initialHistory = [...Array(20)].map((_, i) => {
        const time = new Date();
        time.setSeconds(time.getSeconds() - (20 - i) * 2);
        return {
            timestamp: time.toLocaleTimeString(),
            stages: JSON.parse(JSON.stringify(stages)),
            goldenMetrics: { ...goldenMetrics },
            alarms: []
        };
    });
    setHistory(initialHistory);
  }, []);

  // Recording History
  useEffect(() => {
    if (!simulationMode || isPlaybackMode) return;
    
    const interval = setInterval(() => {
        const snapshot = {
            timestamp: new Date().toLocaleTimeString(),
            stages: JSON.parse(JSON.stringify(stages)),
            goldenMetrics: { ...goldenMetrics },
            alarms: [...activeAlarms]
        };
        
        setHistory(prev => {
            const next = [...prev, snapshot];
            if (next.length > 60) return next.slice(1);
            return next;
        });
    }, 2000);
    
    return () => clearInterval(interval);
  }, [simulationMode, stages, goldenMetrics, activeAlarms, isPlaybackMode]);

  // Current State (Live or Playback)
  const currentStages = isPlaybackMode && history[playbackIndex] ? history[playbackIndex].stages : stages;
  const currentGoldenMetrics = isPlaybackMode && history[playbackIndex] ? history[playbackIndex].goldenMetrics : goldenMetrics;
  const currentAlarms = isPlaybackMode && history[playbackIndex] ? history[playbackIndex].alarms : activeAlarms;

  const triggerAlarm = useCallback((alarm) => {
    if (isPlaybackMode) return;
    setActiveAlarms(prev => {
      if (prev.find(a => a.id === alarm.id)) return prev;
      return [...prev, { ...alarm, timestamp: new Date() }];
    });

    if (alarm.severity === 'CRITICAL') {
        if (alarm.stage) {
            setStages(prev => ({
                ...prev,
                [alarm.stage]: { ...prev[alarm.stage], status: 'Fault' }
            }));
        }
    }
  }, [isPlaybackMode]);

  const resolveAlarm = useCallback((alarmId) => {
    setActiveAlarms(prev => prev.filter(a => a.id !== alarmId));
  }, []);

  // Simulation Logic
  useEffect(() => {
    if (!simulationMode || isPlaybackMode) return;

    const interval = setInterval(() => {
      setStages(prev => {
        const next = JSON.parse(JSON.stringify(prev));
        next.Intake.metrics.flow += (Math.random() - 0.5) * 10;
        next.Intake.metrics.level += (Math.random() - 0.5) * 0.5;
        next.Dosing.metrics.ph += (Math.random() - 0.5) * 0.05;
        next.Filtration.metrics.pressure += (Math.random() - 0.5) * 0.01;
        next.Distribution.metrics.pressure += (Math.random() - 0.5) * 0.1;
        return next;
      });

      setGoldenMetrics(prev => ({
        chlorine: prev.chlorine + (Math.random() - 0.5) * 0.01,
        turbidity: prev.turbidity + (Math.random() - 0.5) * 0.005
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, [simulationMode, isPlaybackMode]);

  const value = {
    simulationMode,
    setSimulationMode,
    theme,
    setTheme,
    history,
    playbackIndex,
    setPlaybackIndex,
    isPlaybackMode,
    config,
    setConfig,
    stages: currentStages,
    goldenMetrics: currentGoldenMetrics,
    activeAlarms: currentAlarms,
    triggerAlarm,
    resolveAlarm
  };

  return <HmiContext.Provider value={value}>{children}</HmiContext.Provider>;
};
