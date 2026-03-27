import React, { useState, useMemo } from 'react';
import { 
  Trophy, Users, Activity, Flag, Plus, Trash2, 
  Clock, CheckCircle, AlertTriangle, ChevronRight, Medal
} from 'lucide-react';

// --- UTILIDADES ---
const formatTime = (seconds) => {
  if (seconds === Infinity || seconds === undefined) return "--:--";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const getBestAttempt = (attempts) => {
  if (!attempts || attempts.length === 0) return { percent: 0, time: Infinity, isSet: false };
  return attempts.reduce((best, current) => {
    if (current.percent > best.percent) return { ...current, isSet: true };
    if (current.percent === best.percent && current.time < best.time) return { ...current, isSet: true };
    return best;
  }, { percent: 0, time: Infinity, isSet: false });
};

// --- COMPONENTE PRINCIPAL ---
export default function AdaGamesDashboard() {
  const [activeTab, setActiveTab] = useState('teams');
  
  // Estado Principal: Equipos y sus puntuaciones
  const [teams, setTeams] = useState([]);

  // --- LOGICA DE ESTADO ---
  const addTeam = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const name = formData.get('name');
    const weight = parseFloat(formData.get('weight'));

    if (!name || isNaN(weight)) return;

    const newTeam = {
      id: Date.now().toString(),
      name,
      weight,
      phase1: { round1: [], round2: [], round3: [] },
      phase2: [],
      suddenDeath: null
    };

    setTeams([...teams, newTeam]);
    e.target.reset();
  };

  const deleteTeam = (id) => {
    if(window.confirm('¿Seguro que deseas eliminar este equipo?')) {
      setTeams(teams.filter(t => t.id !== id));
    }
  };

  const addAttempt = (teamId, phase, round, percent, time) => {
    setTeams(prevTeams => prevTeams.map(team => {
      if (team.id !== teamId) return team;
      const newTeam = { ...team };
      
      if (phase === 1) {
        newTeam.phase1[round] = [...newTeam.phase1[round], { percent, time }];
      } else if (phase === 2) {
        newTeam.phase2 = [...newTeam.phase2, { percent, time }];
      }
      return newTeam;
    }));
  };

  const setSuddenDeath = (teamId, percent, time) => {
    setTeams(prevTeams => prevTeams.map(team => {
      if (team.id !== teamId) return team;
      return { ...team, suddenDeath: { percent, time } };
    }));
  };

  // --- CALCULOS DE RANKING ---
  const phase1Standings = useMemo(() => {
    return teams.map(team => {
      const bestR1 = getBestAttempt(team.phase1.round1);
      const bestR2 = getBestAttempt(team.phase1.round2);
      const bestR3 = getBestAttempt(team.phase1.round3);
      
      const totalPercent = bestR1.percent + bestR2.percent + bestR3.percent;
      // El tiempo total es la suma de los tiempos de sus mejores intentos en cada ronda
      const totalTime = (bestR1.isSet ? bestR1.time : 0) + 
                        (bestR2.isSet ? bestR2.time : 0) + 
                        (bestR3.isSet ? bestR3.time : 0);

      return { ...team, totalPercent, totalTime, bestR1, bestR2, bestR3 };
    }).sort((a, b) => {
      if (b.totalPercent !== a.totalPercent) return b.totalPercent - a.totalPercent; // Mayor %
      return a.totalTime - b.totalTime; // Menor tiempo
    });
  }, [teams]);

  const top3Teams = phase1Standings.slice(0, 3).filter(t => t.totalPercent > 0 || t.totalTime > 0 || teams.length <= 3);

  const phase2Standings = useMemo(() => {
    return top3Teams.map(team => {
      const bestFinal = getBestAttempt(team.phase2);
      return { 
        ...team, 
        bestFinalPercent: bestFinal.percent, 
        bestFinalTime: bestFinal.time,
        isSet: bestFinal.isSet
      };
    }).sort((a, b) => {
      // 1. Porcentaje en la Final
      if (b.bestFinalPercent !== a.bestFinalPercent) return b.bestFinalPercent - a.bestFinalPercent;
      // 2. Tiempo en la Final
      if (a.bestFinalTime !== b.bestFinalTime) return a.bestFinalTime - b.bestFinalTime;
      // 3. Empate Extraordinario 1: Tiempo acumulado Fase 1
      if (a.totalTime !== b.totalTime) return a.totalTime - b.totalTime;
      // 4. Empate Extraordinario 2: Muerte Súbita
      if (a.suddenDeath && b.suddenDeath) {
        if (b.suddenDeath.percent !== a.suddenDeath.percent) return b.suddenDeath.percent - a.suddenDeath.percent;
        if (a.suddenDeath.time !== b.suddenDeath.time) return a.suddenDeath.time - b.suddenDeath.time;
      } else if (a.suddenDeath) { return -1; } else if (b.suddenDeath) { return 1; }
      // 5. Empate Extraordinario 3: Peso del Robot
      return a.weight - b.weight;
    });
  }, [top3Teams]);

  // --- SUBCOMPONENTES DE VISTAS ---
  
  const TeamsView = () => (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-indigo-600"/> Registrar Nuevo Equipo
        </h2>
        <form onSubmit={addTeam} className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Equipo</label>
            <input name="name" type="text" required className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" placeholder="Ej. RoboTitans" />
          </div>
          <div className="w-full md:w-48">
            <label className="block text-sm font-medium text-gray-700 mb-1">Peso del Robot (g/kg)</label>
            <input name="weight" type="number" step="0.1" required className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" placeholder="Ej. 500" />
          </div>
          <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-6 rounded-lg transition-colors">
            Añadir Equipo
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="p-4 font-semibold text-gray-600">Equipo</th>
              <th className="p-4 font-semibold text-gray-600">Peso Registrado</th>
              <th className="p-4 font-semibold text-gray-600 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {teams.length === 0 && <tr><td colSpan="3" className="p-8 text-center text-gray-400">No hay equipos registrados.</td></tr>}
            {teams.map(team => (
              <tr key={team.id} className="hover:bg-gray-50/50">
                <td className="p-4 font-medium text-gray-800">{team.name}</td>
                <td className="p-4 text-gray-600">{team.weight}</td>
                <td className="p-4 text-right">
                  <button onClick={() => deleteTeam(team.id)} className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-colors">
                    <Trash2 className="w-5 h-5"/>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const Phase1View = () => {
    const [selectedRound, setSelectedRound] = useState('round1');
    const [selectedTeam, setSelectedTeam] = useState('');

    const handleAttemptSubmit = (e) => {
      e.preventDefault();
      const percent = parseInt(e.target.percent.value);
      const mins = parseInt(e.target.mins.value) || 0;
      const secs = parseInt(e.target.secs.value) || 0;
      const totalSeconds = (mins * 60) + secs;

      if (totalSeconds > 120) {
        alert("El tiempo máximo permitido es de 2 minutos (120 segundos).");
        return;
      }

      addAttempt(selectedTeam, 1, selectedRound, percent, totalSeconds);
      e.target.reset();
    };

    const teamData = teams.find(t => t.id === selectedTeam);
    const roundAttempts = teamData ? teamData.phase1[selectedRound] : [];
    
    // Reglas: max 3 intentos, o si completó 100% en alguno anterior
    const hasFinishedRound = roundAttempts.length >= 3 || roundAttempts.some(a => a.percent === 100);

    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-800 mb-4">Panel de Control</h3>
            <label className="block text-sm font-medium text-gray-700 mb-1">Seleccionar Ronda</label>
            <select value={selectedRound} onChange={(e) => setSelectedRound(e.target.value)} className="w-full mb-4 border border-gray-300 rounded-lg p-2.5 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
              <option value="round1">Ronda 1</option>
              <option value="round2">Ronda 2</option>
              <option value="round3">Ronda 3</option>
            </select>

            <label className="block text-sm font-medium text-gray-700 mb-1">Seleccionar Equipo</label>
            <select value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
              <option value="">-- Elija un equipo --</option>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedTeam ? (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">{teamData.name} - {selectedRound.replace('round', 'Ronda ')}</h3>
                <span className="bg-indigo-100 text-indigo-800 text-sm font-semibold px-3 py-1 rounded-full">
                  Intentos: {roundAttempts.length} / 3
                </span>
              </div>

              {hasFinishedRound ? (
                <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg p-4 flex items-center gap-3 mb-6">
                  <CheckCircle className="w-6 h-6 text-green-600"/>
                  <div>
                    <p className="font-bold">Participación completada en esta ronda</p>
                    <p className="text-sm text-green-700">El equipo ha agotado sus 3 intentos o alcanzó el 100% de la pista.</p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAttemptSubmit} className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-6 flex flex-wrap gap-4 items-end">
                  <div className="flex-1 min-w-[120px]">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Porcentaje (%)</label>
                    <input name="percent" type="number" min="0" max="100" required className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-indigo-500 focus:border-indigo-500 outline-none" placeholder="0-100" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Minutos</label>
                    <input name="mins" type="number" min="0" max="2" defaultValue="0" required className="w-20 border border-gray-300 rounded-lg p-2.5 focus:ring-indigo-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Segundos</label>
                    <input name="secs" type="number" min="0" max="59" defaultValue="0" required className="w-20 border border-gray-300 rounded-lg p-2.5 focus:ring-indigo-500 outline-none" />
                  </div>
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-6 rounded-lg transition-colors whitespace-nowrap">
                    Registrar Intento
                  </button>
                </form>
              )}

              <h4 className="font-bold text-gray-700 mb-3 border-b pb-2">Historial de Intentos</h4>
              {roundAttempts.length === 0 ? (
                <p className="text-gray-500 italic">No hay intentos registrados aún.</p>
              ) : (
                <ul className="space-y-2">
                  {roundAttempts.map((attempt, idx) => (
                    <li key={idx} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border border-gray-100">
                      <span className="font-medium text-gray-600">Intento {idx + 1}</span>
                      <div className="flex gap-6">
                        <span className="flex items-center gap-1 text-gray-800"><Flag className="w-4 h-4 text-indigo-500"/> {attempt.percent}%</span>
                        <span className="flex items-center gap-1 text-gray-800"><Clock className="w-4 h-4 text-indigo-500"/> {formatTime(attempt.time)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
             <div className="bg-white p-10 rounded-xl shadow-sm border border-gray-100 text-center flex flex-col items-center justify-center h-full text-gray-400">
               <Users className="w-16 h-16 mb-4 text-gray-200" />
               <p className="text-lg">Selecciona un equipo para registrar sus intentos en esta ronda.</p>
             </div>
          )}
        </div>
      </div>
    );
  };

  const Phase2View = () => {
    const [selectedTeam, setSelectedTeam] = useState('');
    const [showSuddenDeath, setShowSuddenDeath] = useState(false);

    if (teams.length < 3) {
      return (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-6 rounded-xl flex items-start gap-4">
          <AlertTriangle className="w-8 h-8 text-amber-600 flex-shrink-0"/>
          <div>
            <h3 className="font-bold text-lg">Fase no disponible</h3>
            <p>Se necesitan al menos 3 equipos registrados para iniciar la Gran Final. Por favor, registre más equipos y complete la Fase 1.</p>
          </div>
        </div>
      );
    }

    const handleAttemptSubmit = (e) => {
      e.preventDefault();
      const percent = parseInt(e.target.percent.value);
      const mins = parseInt(e.target.mins.value) || 0;
      const secs = parseInt(e.target.secs.value) || 0;
      const totalSeconds = (mins * 60) + secs;

      if (totalSeconds > 120) {
        alert("El tiempo máximo permitido es de 2 minutos (120 segundos).");
        return;
      }

      addAttempt(selectedTeam, 2, null, percent, totalSeconds);
      e.target.reset();
    };

    const handleSuddenDeathSubmit = (e) => {
      e.preventDefault();
      const percent = parseInt(e.target.sd_percent.value);
      const mins = parseInt(e.target.sd_mins.value) || 0;
      const secs = parseInt(e.target.sd_secs.value) || 0;
      const totalSeconds = (mins * 60) + secs;
      setSuddenDeath(selectedTeam, percent, totalSeconds);
      e.target.reset();
      setShowSuddenDeath(false);
    };

    const teamData = top3Teams.find(t => t.id === selectedTeam);
    const finalAttempts = teamData ? teamData.phase2 : [];
    const hasFinishedFinal = finalAttempts.length >= 5;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-indigo-600 text-white p-5 rounded-xl shadow-md">
            <h3 className="font-bold mb-2 flex items-center gap-2"><Medal className="w-5 h-5"/> Los 3 Finalistas</h3>
            <ul className="space-y-2 mb-4">
              {top3Teams.map((t, i) => (
                <li key={t.id} className="bg-indigo-700/50 px-3 py-2 rounded-lg flex justify-between items-center">
                  <span>{i+1}. {t.name}</span>
                  <span className="text-xs bg-indigo-800 px-2 py-1 rounded">Clasificado</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <label className="block text-sm font-medium text-gray-700 mb-1">Registrar intento de:</label>
            <select value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)} className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-indigo-500 focus:border-indigo-500 outline-none">
              <option value="">-- Seleccionar Finalista --</option>
              {top3Teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedTeam ? (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">{teamData.name} - Gran Final</h3>
                <span className="bg-indigo-100 text-indigo-800 text-sm font-semibold px-3 py-1 rounded-full">
                  Intentos Usados: {finalAttempts.length} / 5
                </span>
              </div>

              {hasFinishedFinal ? (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-4 flex items-center gap-3 mb-6">
                  <AlertTriangle className="w-6 h-6 text-amber-600"/>
                  <div>
                    <p className="font-bold">Límite de intentos alcanzado</p>
                    <p className="text-sm text-amber-700">El equipo ha utilizado sus 5 intentos (matemáticamente posibles en 30 min).</p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAttemptSubmit} className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-6 flex flex-wrap gap-4 items-end">
                  <div className="flex-1 min-w-[120px]">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Porcentaje (%)</label>
                    <input name="percent" type="number" min="0" max="100" required className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-indigo-500 focus:border-indigo-500 outline-none" placeholder="0-100" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Minutos</label>
                    <input name="mins" type="number" min="0" max="2" defaultValue="0" required className="w-20 border border-gray-300 rounded-lg p-2.5 focus:ring-indigo-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Segundos</label>
                    <input name="secs" type="number" min="0" max="59" defaultValue="0" required className="w-20 border border-gray-300 rounded-lg p-2.5 focus:ring-indigo-500 outline-none" />
                  </div>
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-6 rounded-lg transition-colors whitespace-nowrap">
                    Guardar Pasada
                  </button>
                </form>
              )}

              <div className="flex justify-between items-center mb-3 border-b pb-2 mt-8">
                <h4 className="font-bold text-gray-700">Ventana de 30 Minutos (Historial)</h4>
                <button onClick={() => setShowSuddenDeath(!showSuddenDeath)} className="text-sm text-red-600 hover:text-red-800 font-medium">
                  {showSuddenDeath ? 'Ocultar Muerte Súbita' : 'Registrar Muerte Súbita (Solo Empate)'}
                </button>
              </div>

              {showSuddenDeath && (
                <form onSubmit={handleSuddenDeathSubmit} className="bg-red-50 p-4 rounded-lg border border-red-200 mb-6 flex flex-wrap gap-4 items-end animate-fade-in">
                  <div className="flex-1 min-w-[120px]">
                    <label className="block text-sm font-medium text-red-800 mb-1">Criterio 2: % Muerte Súbita</label>
                    <input name="sd_percent" type="number" min="0" max="100" required className="w-full border border-red-300 rounded-lg p-2.5 outline-none" placeholder="0-100" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-red-800 mb-1">Minutos</label>
                    <input name="sd_mins" type="number" min="0" max="2" defaultValue="0" required className="w-20 border border-red-300 rounded-lg p-2.5 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-red-800 mb-1">Segundos</label>
                    <input name="sd_secs" type="number" min="0" max="59" defaultValue="0" required className="w-20 border border-red-300 rounded-lg p-2.5 outline-none" />
                  </div>
                  <button type="submit" className="bg-red-600 hover:bg-red-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors whitespace-nowrap">
                    Guardar
                  </button>
                </form>
              )}

              {teamData.suddenDeath && (
                <div className="bg-red-100 text-red-900 p-3 rounded-lg mb-4 flex justify-between items-center">
                  <span className="font-bold">Registro de Muerte Súbita:</span>
                  <span className="flex gap-4">
                    <span>{teamData.suddenDeath.percent}%</span>
                    <span>{formatTime(teamData.suddenDeath.time)}</span>
                  </span>
                </div>
              )}

              {finalAttempts.length === 0 ? (
                <p className="text-gray-500 italic">El equipo aún no ha realizado intentos en la final.</p>
              ) : (
                <ul className="space-y-2">
                  {finalAttempts.map((attempt, idx) => (
                    <li key={idx} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border border-gray-100">
                      <span className="font-medium text-gray-600">Pasada {idx + 1}</span>
                      <div className="flex gap-6">
                        <span className="flex items-center gap-1 text-gray-800"><Flag className="w-4 h-4 text-indigo-500"/> {attempt.percent}%</span>
                        <span className="flex items-center gap-1 text-gray-800"><Clock className="w-4 h-4 text-indigo-500"/> {formatTime(attempt.time)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
             <div className="bg-white p-10 rounded-xl shadow-sm border border-gray-100 text-center flex flex-col items-center justify-center h-full text-gray-400">
               <Trophy className="w-16 h-16 mb-4 text-gray-200" />
               <p className="text-lg">Selecciona un equipo finalista para gestionar sus pasadas.</p>
             </div>
          )}
        </div>
      </div>
    );
  };

  const LeaderboardView = () => (
    <div className="space-y-8">
      {/* CUADRO DE HONOR - GRAN FINAL */}
      {top3Teams.length > 0 && (
        <div className="bg-white rounded-xl shadow-md border border-indigo-100 overflow-hidden">
          <div className="bg-indigo-600 p-4 text-white flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2"><Trophy className="w-6 h-6"/> Podio: Gran Final</h2>
            <span className="text-indigo-200 text-sm">Se prioriza Mejor % Final, luego Tiempo</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-indigo-50/50 border-b border-indigo-100">
                <tr>
                  <th className="p-4 font-semibold text-gray-700">Pos</th>
                  <th className="p-4 font-semibold text-gray-700">Equipo</th>
                  <th className="p-4 font-semibold text-gray-700 text-center">Mejor Recorrido Final</th>
                  <th className="p-4 font-semibold text-gray-700 text-center">Mejor Tiempo Final</th>
                  <th className="p-4 font-semibold text-gray-700 text-center text-xs text-gray-500">Desempates<br/>(Fase 1 / Muerte S. / Peso)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {phase2Standings.map((team, index) => (
                  <tr key={team.id} className={index === 0 ? "bg-amber-50" : index === 1 ? "bg-gray-50" : index === 2 ? "bg-orange-50" : ""}>
                    <td className="p-4 font-bold">
                      {index === 0 ? <span className="text-yellow-600 text-xl">1°</span> : 
                       index === 1 ? <span className="text-gray-500 text-xl">2°</span> : 
                       <span className="text-amber-700 text-xl">3°</span>}
                    </td>
                    <td className="p-4 font-bold text-gray-800">{team.name}</td>
                    <td className="p-4 text-center font-bold text-indigo-700 text-lg">
                      {team.isSet ? `${team.bestFinalPercent}%` : '-'}
                    </td>
                    <td className="p-4 text-center font-medium text-gray-700">
                      {team.isSet ? formatTime(team.bestFinalTime) : '-'}
                    </td>
                    <td className="p-4 text-center text-xs text-gray-500">
                      {formatTime(team.totalTime)} / {team.suddenDeath ? `${team.suddenDeath.percent}%` : '-'} / {team.weight}g
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CLASIFICACION FASE 1 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gray-100 p-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2"><Activity className="w-5 h-5"/> Ranking General: Fase 1 (Eliminatorias)</h2>
          <span className="text-sm text-gray-500">Suma de % R1+R2+R3. Desempate: Suma Tiempos</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-white border-b border-gray-200">
              <tr>
                <th className="p-3 font-semibold text-gray-600">Pos</th>
                <th className="p-3 font-semibold text-gray-600">Equipo</th>
                <th className="p-3 font-semibold text-gray-600 text-center">Ronda 1</th>
                <th className="p-3 font-semibold text-gray-600 text-center">Ronda 2</th>
                <th className="p-3 font-semibold text-gray-600 text-center">Ronda 3</th>
                <th className="p-3 font-bold text-gray-800 text-center bg-gray-50">Total % (Max 300)</th>
                <th className="p-3 font-semibold text-gray-600 text-center">T. Desempate</th>
                <th className="p-3 font-semibold text-gray-600 text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {phase1Standings.map((team, index) => {
                const isTop3 = index < 3 && (team.totalPercent > 0 || team.totalTime > 0);
                return (
                  <tr key={team.id} className={`hover:bg-gray-50/50 ${isTop3 ? 'bg-indigo-50/30' : ''}`}>
                    <td className="p-3 font-medium text-gray-700">{index + 1}</td>
                    <td className="p-3 font-bold text-gray-800">{team.name}</td>
                    <td className="p-3 text-center text-sm">
                      <div className="font-semibold">{team.bestR1.isSet ? `${team.bestR1.percent}%` : '-'}</div>
                      <div className="text-gray-400 text-xs">{team.bestR1.isSet ? formatTime(team.bestR1.time) : ''}</div>
                    </td>
                    <td className="p-3 text-center text-sm">
                      <div className="font-semibold">{team.bestR2.isSet ? `${team.bestR2.percent}%` : '-'}</div>
                      <div className="text-gray-400 text-xs">{team.bestR2.isSet ? formatTime(team.bestR2.time) : ''}</div>
                    </td>
                    <td className="p-3 text-center text-sm">
                      <div className="font-semibold">{team.bestR3.isSet ? `${team.bestR3.percent}%` : '-'}</div>
                      <div className="text-gray-400 text-xs">{team.bestR3.isSet ? formatTime(team.bestR3.time) : ''}</div>
                    </td>
                    <td className="p-3 text-center font-bold text-indigo-700 bg-gray-50">
                      {team.totalPercent}%
                    </td>
                    <td className="p-3 text-center text-sm text-gray-600">
                      {formatTime(team.totalTime)}
                    </td>
                    <td className="p-3 text-center">
                      {isTop3 ? (
                        <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded-full uppercase">Clasificado</span>
                      ) : (
                        <span className="text-gray-400 text-xs">Eliminado</span>
                      )}
                    </td>
                  </tr>
                )
              })}
              {phase1Standings.length === 0 && (
                <tr><td colSpan="8" className="p-8 text-center text-gray-400">Sin datos de equipos para procesar clasificaciones.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col md:flex-row">
      {/* SIDEBAR NAVEGACION */}
      <aside className="w-full md:w-64 bg-slate-900 text-slate-300 flex-shrink-0 flex flex-col">
        <div className="p-6 bg-slate-950 border-b border-slate-800">
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Activity className="text-indigo-500 w-6 h-6"/> ADAGAMES
          </h1>
          <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">Sistema de Puntuación</p>
        </div>
        
        <nav className="flex-1 py-4 px-3 space-y-1">
          <button onClick={() => setActiveTab('teams')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === 'teams' ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-slate-800 hover:text-white'}`}>
            <Users className="w-5 h-5"/> Equipos
          </button>
          <button onClick={() => setActiveTab('phase1')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === 'phase1' ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-slate-800 hover:text-white'}`}>
            <Flag className="w-5 h-5"/> Fase 1: Eliminatorias
          </button>
          <button onClick={() => setActiveTab('phase2')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === 'phase2' ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-slate-800 hover:text-white'}`}>
            <Trophy className="w-5 h-5"/> Fase 2: Gran Final
          </button>
          <button onClick={() => setActiveTab('leaderboard')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === 'leaderboard' ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-slate-800 hover:text-white'}`}>
            <Activity className="w-5 h-5"/> Tabla de Posiciones
          </button>
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-500">
          Evaluación Técnica: Eficacia primero (%), Eficiencia después (Tiempo).
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <header className="mb-8 flex items-center text-gray-500 text-sm">
          <span>Panel de Control</span>
          <ChevronRight className="w-4 h-4 mx-2" />
          <span className="font-semibold text-indigo-600 capitalize">
            {activeTab === 'teams' ? 'Gestión de Equipos' : 
             activeTab === 'phase1' ? 'Rondas Clasificatorias' : 
             activeTab === 'phase2' ? 'Triangular Final' : 'Resultados Generales'}
          </span>
        </header>

        {activeTab === 'teams' && <TeamsView />}
        {activeTab === 'phase1' && <Phase1View />}
        {activeTab === 'phase2' && <Phase2View />}
        {activeTab === 'leaderboard' && <LeaderboardView />}
      </main>
    </div>
  );
}