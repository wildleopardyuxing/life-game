
import React, { useState, useEffect, useRef } from 'react';
import { Area, Player, GameState, WeatherType, Weather, UPGRADE_COSTS, Card, CardType } from './types';
import { WEATHER_CARDS, INITIAL_FOOD_DECK, AREA_COLORS, ORGAN_CARDS } from './constants';

const CardUI: React.FC<{ card: Card, onAction?: () => void, isEquipped?: boolean }> = ({ card, onAction, isEquipped }) => {
  const rarityColors = {
    Common: 'from-slate-600 to-slate-800 border-slate-500',
    Rare: 'from-sky-700 to-sky-900 border-sky-400',
    Epic: 'from-purple-700 to-purple-900 border-purple-400'
  };

  return (
    <div className={`relative w-32 h-44 rounded-xl border-2 bg-gradient-to-br ${rarityColors[card.rarity]} p-2 shadow-lg flex flex-col justify-between cursor-pointer hover:-translate-y-2 transition-transform shrink-0`}>
      <div className="text-[10px] font-bold text-white/50 uppercase">{card.type}</div>
      <div className="text-sm font-black text-white leading-tight mt-1">{card.name}</div>
      <div className="flex-grow flex items-center justify-center my-2">
        <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-2xl">
          {card.name.includes('爪') ? '🐾' : card.name.includes('壳') ? '🛡️' : card.name.includes('胃') ? '🍖' : '🧬'}
        </div>
      </div>
      <div className="text-[9px] text-slate-200 leading-tight h-10 overflow-hidden">{card.description}</div>
      {onAction && (
        <button onClick={(e) => { e.stopPropagation(); onAction(); }} className="mt-2 w-full py-1 bg-white/20 hover:bg-white/40 rounded text-[10px] font-bold transition-colors">
          {isEquipped ? '卸下' : '装备'}
        </button>
      )}
    </div>
  );
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    players: [
      { id: 1, name: '玩家 1', level: 1, energy: 2, area: Area.FOOD, isProtected: false, organSlotCount: 3, hand: [], equippedOrgans: [] },
      { id: 2, name: '玩家 2', level: 1, energy: 2, area: Area.FOOD, isProtected: false, organSlotCount: 3, hand: [], equippedOrgans: [] },
    ],
    currentPlayerIndex: 0,
    round: 1,
    weather: WEATHER_CARDS[0],
    foodDeck: [...INITIAL_FOOD_DECK].sort(() => Math.random() - 0.5),
    logs: ['生命溯源开始！进化或淘汰，就在转瞬之间。'],
    winner: null,
    turnStep: 'gather',
    movesThisRound: 0,
    cardDeck: [...ORGAN_CARDS].sort(() => Math.random() - 0.5),
  });

  const [duelModal, setDuelModal] = useState<{ attacker: Player, defender: Player, cards: boolean[], revealedIndex: number | null } | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [gameState.logs]);

  const addLog = (msg: string) => {
    setGameState(prev => ({ ...prev, logs: [...prev.logs, msg] }));
  };

  const equipOrgan = (playerIdx: number, cardId: string) => {
    setGameState(prev => {
      const p = prev.players[playerIdx];
      const cardIdx = p.hand.findIndex(c => c.id === cardId);
      if (cardIdx === -1) return prev;
      if (p.equippedOrgans.length >= p.organSlotCount) {
        addLog(`${p.name} 的器官槽位已满！请先升级以解锁更多槽位。`);
        return prev;
      }
      const card = p.hand[cardIdx];
      const newPlayers = [...prev.players];
      newPlayers[playerIdx].hand.splice(cardIdx, 1);
      newPlayers[playerIdx].equippedOrgans.push(card);
      addLog(`${p.name} 装备了器官：【${card.name}】`);
      return { ...prev, players: newPlayers };
    });
  };

  const handleGather = () => {
    const player = gameState.players[gameState.currentPlayerIndex];
    if (player.area === Area.SAFETY) {
      addLog(`${player.name} 在安全区观察局势，并未采集。`);
      setGameState(prev => ({ ...prev, turnStep: 'action' }));
      return;
    }

    const bonus = player.equippedOrgans.find(o => o.id === 'o3') ? 1 : 0;
    const energyGained = (gameState.foodDeck[0] || 1) + bonus;
    
    setGameState(prev => {
      const newPlayers = [...prev.players];
      newPlayers[prev.currentPlayerIndex].energy += energyGained;
      const shouldDraw = Math.random() > 0.6;
      if (shouldDraw && prev.cardDeck.length > 0) {
        const card = prev.cardDeck[0];
        newPlayers[prev.currentPlayerIndex].hand.push(card);
        setTimeout(() => addLog(`${player.name} 在觅食中意外获得基因片断：【${card.name}】`), 100);
        return { ...prev, players: newPlayers, foodDeck: prev.foodDeck.slice(1), cardDeck: prev.cardDeck.slice(1), turnStep: 'action' };
      }
      return { ...prev, players: newPlayers, foodDeck: prev.foodDeck.slice(1), turnStep: 'action' };
    });
    addLog(`${player.name} 采集获得 ${energyGained} 点能量。`);
  };

  const handleUpgrade = () => {
    const player = gameState.players[gameState.currentPlayerIndex];
    if (player.level >= 4) return;
    let cost = UPGRADE_COSTS[player.level];
    if (gameState.weather?.name.includes('温')) cost += 1;

    if (player.energy >= cost) {
      setGameState(prev => {
        const newPlayers = [...prev.players];
        const p = newPlayers[prev.currentPlayerIndex];
        p.energy -= cost;
        p.level += 1;
        p.organSlotCount = p.level === 2 ? 4 : p.level === 3 ? 5 : 6;
        if (p.level === 4 && p.energy >= 10) return { ...prev, players: newPlayers, winner: p };
        return { ...prev, players: newPlayers };
      });
      addLog(`${player.name} 完成了基因飞跃，达到 LV${player.level + 1}。`);
    } else {
      addLog(`进化能量不足（需 ${cost} ⚡）。`);
    }
  };

  const startDuel = (defender: Player) => {
    const attacker = gameState.players[gameState.currentPlayerIndex];
    const duelCards = [...Array(10).fill(true), ...Array(6).fill(false)].sort(() => Math.random() - 0.5);
    setDuelModal({ attacker, defender, cards: duelCards, revealedIndex: null });
    addLog(`${attacker.name} 向 ${defender.name} 发起了生存决斗！`);
  };

  const selectDuelCard = (index: number) => {
    if (!duelModal || duelModal.revealedIndex !== null) return;
    setDuelModal(prev => prev ? { ...prev, revealedIndex: index } : null);
    
    setTimeout(() => {
      if (!duelModal) return;
      const isWin = duelModal.cards[index];
      const { attacker, defender } = duelModal;

      setGameState(prev => {
        const newPlayers = [...prev.players];
        const aIdx = newPlayers.findIndex(p => p.id === attacker.id);
        const dIdx = newPlayers.findIndex(p => p.id === defender.id);
        const hasClaw = newPlayers[aIdx].equippedOrgans.some(o => o.id === 'o1');
        const hasShell = newPlayers[dIdx].equippedOrgans.some(o => o.id === 'o2');
        const hasRevive = newPlayers[dIdx].equippedOrgans.some(o => o.id === 'o6');

        if (isWin) {
          let transfer = Math.ceil(newPlayers[dIdx].energy / 2);
          if (hasClaw) transfer += 2;
          newPlayers[aIdx].energy += transfer;
          newPlayers[dIdx].energy = Math.max(0, newPlayers[dIdx].energy - transfer);
          if (!hasRevive) newPlayers[dIdx].level = 1;
          newPlayers[dIdx].isProtected = true;
          addLog(`决斗：${attacker.name} 获胜！夺取 ${transfer} 能量，目标退化至1级。`);
        } else {
          let penalty = 3;
          if (hasShell) penalty = Math.max(0, penalty - 1);
          newPlayers[aIdx].energy = Math.max(0, newPlayers[aIdx].energy - penalty);
          newPlayers[dIdx].energy += penalty;
          addLog(`决斗：${defender.name} 防御成功！${attacker.name} 损失 ${penalty} 能量。`);
        }
        return { ...prev, players: newPlayers, turnStep: 'end' };
      });
      setDuelModal(null);
    }, 1500);
  };

  const nextTurn = () => {
    setGameState(prev => {
      const nextIndex = (prev.currentPlayerIndex + 1) % prev.players.length;
      let nextRound = prev.round;
      let nextWeather = prev.weather;
      let nextMoves = prev.movesThisRound + 1;

      if (nextMoves >= prev.players.length) {
        nextRound += 1;
        nextMoves = 0;
        nextWeather = WEATHER_CARDS[Math.floor(Math.random() * WEATHER_CARDS.length)];
        const updatedPlayers = prev.players.map(p => ({
          ...p,
          energy: nextWeather!.type === WeatherType.BAD ? Math.max(0, p.energy - 1) : p.energy,
          isProtected: false
        }));
        addLog(`--- 第 ${nextRound} 轮 --- 天气：${nextWeather.name}`);
        return { ...prev, players: updatedPlayers, currentPlayerIndex: nextIndex, round: nextRound, weather: nextWeather, movesThisRound: nextMoves, turnStep: 'gather' };
      }
      return { ...prev, currentPlayerIndex: nextIndex, turnStep: 'gather', movesThisRound: nextMoves };
    });
  };

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  
  // 查找战斗区可攻击目标
  const duelTargets = gameState.players.filter(p => 
    p.id !== currentPlayer.id && 
    p.area === Area.BATTLE && 
    currentPlayer.area === Area.BATTLE && 
    !p.isProtected && 
    currentPlayer.level >= p.level
  );

  return (
    <div className="max-w-7xl mx-auto p-4 flex flex-col h-screen overflow-hidden text-slate-100 font-sans">
      {/* Top HUD */}
      <div className="flex justify-between items-center mb-6 bg-slate-800/80 backdrop-blur border border-white/10 p-4 rounded-3xl shadow-2xl shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-2xl shadow-[0_0_20px_rgba(16,185,129,0.4)]">🧬</div>
          <div>
            <h1 className="text-xl font-black tracking-widest text-emerald-400">LIFE ORIGIN</h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Round {gameState.round} • Turn: {currentPlayer.name}</p>
          </div>
        </div>
        <div className={`px-6 py-2 rounded-2xl border flex flex-col items-center min-w-[140px] transition-colors ${gameState.weather?.type === WeatherType.GOOD ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-rose-500/50 bg-rose-500/10'}`}>
          <span className="text-[10px] font-black opacity-50 uppercase tracking-widest">{gameState.weather?.type}</span>
          <span className="text-lg font-bold">{gameState.weather?.name}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-grow overflow-hidden">
        {/* Main Board */}
        <div className="lg:col-span-3 flex flex-col gap-6 overflow-y-auto pb-10 scrollbar-hide">
          
          {/* Areas Area */}
          <div className="grid grid-cols-3 gap-4 h-32 shrink-0">
            {Object.values(Area).map((area) => (
              <div key={area} className={`${AREA_COLORS[area]} border-2 border-dashed rounded-[2rem] p-3 flex flex-col items-center justify-between transition-all group hover:bg-white/5`}>
                <span className="font-black text-[10px] tracking-widest opacity-40 group-hover:opacity-100 transition-opacity uppercase">{area}</span>
                <div className="flex -space-x-2">
                  {gameState.players.filter(p => p.area === area).map(p => (
                    <div key={p.id} className={`w-10 h-10 rounded-full flex items-center justify-center border-2 shadow-xl text-sm font-bold transition-all ${p.id === currentPlayer.id ? 'bg-white text-slate-900 border-yellow-400 scale-110 z-10 animate-pulse' : 'bg-slate-800 border-slate-600'}`}>
                      {p.id}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Player Hand & Equipped */}
          <div className="bg-slate-800/40 border border-white/5 p-6 rounded-[2.5rem] shrink-0">
            <div className="flex justify-between items-end mb-4">
              <h2 className="text-xs font-black uppercase tracking-widest text-slate-400">已进化性状 (Equipped)</h2>
              <span className="text-[10px] text-slate-500">槽位: {currentPlayer.equippedOrgans.length}/{currentPlayer.organSlotCount}</span>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {currentPlayer.equippedOrgans.length === 0 && <div className="h-44 w-full flex items-center justify-center border-2 border-dashed border-white/5 rounded-xl text-slate-600 font-bold italic text-sm">尚无特殊进化</div>}
              {currentPlayer.equippedOrgans.map(card => (
                <CardUI key={card.id} card={card} isEquipped />
              ))}
            </div>

            <div className="mt-6 flex justify-between items-end mb-4">
              <h2 className="text-xs font-black uppercase tracking-widest text-slate-400">待表达基因 (Hand)</h2>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
               {currentPlayer.hand.length === 0 && <div className="h-44 w-full flex items-center justify-center border-2 border-dashed border-white/5 rounded-xl text-slate-600 font-bold italic text-sm">暂未发现有益突变</div>}
               {currentPlayer.hand.map(card => (
                 <CardUI key={card.id} card={card} onAction={() => equipOrgan(gameState.currentPlayerIndex, card.id)} />
               ))}
            </div>
          </div>

          {/* Dynamic Action Panel */}
          <div className="mt-auto bg-slate-900 border border-white/10 p-6 rounded-[3rem] shadow-2xl shrink-0">
            <div className="flex flex-col gap-4">
              
              {/* Special Battle Action Trigger */}
              {gameState.turnStep === 'action' && currentPlayer.area === Area.BATTLE && duelTargets.length > 0 && (
                <div className="bg-rose-500/10 border border-rose-500/30 p-4 rounded-2xl animate-in fade-in slide-in-from-bottom-2">
                  <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-3">检测到可攻击目标 (Threats Detected)</p>
                  <div className="flex gap-3">
                    {duelTargets.map(target => (
                      <button 
                        key={target.id} 
                        onClick={() => startDuel(target)}
                        className="flex items-center gap-3 px-4 py-2 bg-rose-600 hover:bg-rose-500 rounded-xl transition-all shadow-lg shadow-rose-900/40 group"
                      >
                        <span className="text-xl group-hover:scale-125 transition-transform">⚔️</span>
                        <div className="text-left">
                          <div className="text-xs font-black uppercase tracking-tighter">Attack {target.name}</div>
                          <div className="text-[9px] font-bold opacity-70">LV {target.level} • {target.energy}⚡</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3 items-center">
                {gameState.turnStep === 'gather' && (
                  <button onClick={handleGather} className="px-10 py-4 bg-emerald-600 hover:bg-emerald-500 rounded-2xl font-black text-lg shadow-lg shadow-emerald-900/40 active:scale-95 transition-all">
                    🍎 采集资源
                  </button>
                )}
                {gameState.turnStep === 'action' && (
                  <>
                    <button onClick={handleUpgrade} disabled={currentPlayer.level >= 4} className="px-8 py-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-30 rounded-2xl font-black transition-all">
                      ⬆️ 进化等级
                    </button>
                    <div className="h-10 w-px bg-white/10 mx-1" />
                    
                    <div className="flex gap-1 bg-slate-800 p-1 rounded-2xl border border-white/5">
                      {Object.values(Area).map(a => (
                        <button key={a} onClick={() => {
                          if (gameState.weather?.type === WeatherType.BAD) return addLog('极端天气，迁徙通道已关闭');
                          setGameState(prev => {
                            const newP = [...prev.players];
                            newP[prev.currentPlayerIndex].area = a;
                            return { ...prev, players: newP };
                          });
                          addLog(`${currentPlayer.name} 迁徙到了 ${a}`);
                        }} className={`px-4 py-2 text-[10px] font-black rounded-xl transition-all uppercase tracking-tighter ${currentPlayer.area === a ? 'bg-white text-slate-900' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}>
                          {a.replace('区', '')}
                        </button>
                      ))}
                    </div>

                    <button onClick={() => setGameState(prev => ({ ...prev, turnStep: 'end' }))} className="px-6 py-4 bg-amber-600 hover:bg-amber-500 rounded-2xl font-black text-sm ml-auto transition-all">
                      ✅ 结束行动
                    </button>
                  </>
                )}
                {gameState.turnStep === 'end' && (
                  <button onClick={nextTurn} className="w-full py-4 bg-white text-slate-900 rounded-2xl font-black text-xl hover:bg-slate-200 shadow-xl transition-all">
                    确认并上传基因数据
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-6 h-full overflow-hidden">
          <div className="space-y-3 shrink-0">
             {gameState.players.map(p => (
               <div key={p.id} className={`p-4 rounded-2xl border transition-all ${p.id === currentPlayer.id ? 'bg-slate-800 border-emerald-500/50 ring-2 ring-emerald-500/10' : 'bg-slate-900 border-white/5 opacity-50'}`}>
                 <div className="flex justify-between items-center mb-1">
                    <span className="font-black text-[10px] uppercase tracking-widest text-slate-400">ID: 00{p.id}</span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black ${p.level === 4 ? 'bg-amber-500 text-black' : 'bg-sky-500 text-white'}`}>LV {p.level}</span>
                 </div>
                 <div className="text-xl font-black">{p.energy} <span className="text-[10px] font-normal opacity-40 uppercase tracking-tighter">Energy</span></div>
                 {p.isProtected && <div className="text-[8px] font-black text-sky-400 tracking-widest mt-1 animate-pulse">🛡️ PROTECTED</div>}
               </div>
             ))}
          </div>
          
          <div className="flex-grow bg-slate-950/50 rounded-[2rem] border border-white/5 flex flex-col overflow-hidden">
            <div className="p-3 bg-white/5 font-black text-[9px] uppercase tracking-[0.2em] text-slate-500">Evolution Log</div>
            <div className="p-4 overflow-y-auto space-y-2 font-mono text-[10px] leading-relaxed scrollbar-hide">
              {gameState.logs.map((log, i) => (
                <div key={i} className={`${log.includes('---') ? 'text-emerald-400 font-bold border-y border-emerald-500/10 py-2 my-2' : 'text-slate-400'}`}>
                  {`> ${log}`}
                </div>
              ))}
              <div ref={logEndRef} />
            </div>
          </div>
        </div>
      </div>

      {/* Duel Interactive Modal */}
      {duelModal && (
        <div className="fixed inset-0 bg-slate-950/98 backdrop-blur-2xl z-50 flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="mb-8 text-center">
            <h2 className="text-6xl font-black text-rose-500 italic tracking-tighter mb-2 animate-pulse">SURVIVAL DUEL</h2>
            <p className="text-slate-400 font-bold tracking-widest uppercase text-xs">基因博弈：挑选一张卡牌决定你的命运</p>
          </div>
          
          <div className="grid grid-cols-4 md:grid-cols-8 gap-3 max-w-4xl">
            {duelModal.cards.map((isWin, idx) => (
              <div 
                key={idx} 
                onClick={() => selectDuelCard(idx)}
                className={`relative w-20 h-28 rounded-xl border-2 cursor-pointer transition-all duration-700 preserve-3d
                  ${duelModal.revealedIndex === idx ? 'rotate-y-180' : 'hover:-translate-y-3 hover:border-rose-500 hover:shadow-[0_0_20px_rgba(244,63,94,0.3)]'}
                  ${duelModal.revealedIndex !== null && idx !== duelModal.revealedIndex ? 'opacity-10 scale-90 blur-sm' : ''}
                  bg-slate-800 border-white/10
                `}
                style={{ transformStyle: 'preserve-3d', transform: duelModal.revealedIndex === idx ? 'rotateY(180deg)' : '' }}
              >
                <div className="absolute inset-0 backface-hidden flex items-center justify-center text-rose-500/20 text-3xl font-black">
                  ?
                </div>
                <div className={`absolute inset-0 backface-hidden rotate-y-180 flex items-center justify-center rounded-xl font-black text-[10px] text-center p-2
                  ${isWin ? 'bg-emerald-600 text-white shadow-[0_0_30px_rgba(16,185,129,0.5)]' : 'bg-rose-900 text-rose-200 shadow-[0_0_30px_rgba(159,18,57,0.5)]'}
                `} style={{ backfaceVisibility: 'hidden' }}>
                  {isWin ? '掠夺成功\nRAPE SUCCESS' : '反击失败\nDEFEND FAIL'}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-16 flex items-center gap-12 w-full max-w-3xl">
            <div className="flex-1 p-6 bg-slate-900/50 rounded-3xl border border-rose-500/30 text-center relative overflow-hidden group">
              <div className="absolute inset-0 bg-rose-500/5 group-hover:bg-rose-500/10 transition-colors"></div>
              <div className="relative z-10">
                <div className="text-[10px] font-bold text-rose-500 uppercase tracking-widest">Attacker</div>
                <div className="text-3xl font-black mt-1">{duelModal.attacker.name}</div>
                <div className="text-xs opacity-50 mt-1">LV {duelModal.attacker.level} • {duelModal.attacker.energy}⚡</div>
              </div>
            </div>
            <div className="text-5xl font-black text-slate-800 italic select-none">VS</div>
            <div className="flex-1 p-6 bg-slate-900/50 rounded-3xl border border-sky-500/30 text-center relative overflow-hidden group">
              <div className="absolute inset-0 bg-sky-500/5 group-hover:bg-sky-500/10 transition-colors"></div>
              <div className="relative z-10">
                <div className="text-[10px] font-bold text-sky-500 uppercase tracking-widest">Defender</div>
                <div className="text-3xl font-black mt-1">{duelModal.defender.name}</div>
                <div className="text-xs opacity-50 mt-1">LV {duelModal.defender.level} • {duelModal.defender.energy}⚡</div>
              </div>
            </div>
          </div>
          
          <button 
            onClick={() => setDuelModal(null)} 
            disabled={duelModal.revealedIndex !== null}
            className="mt-12 text-slate-600 hover:text-white transition-colors text-xs font-bold uppercase tracking-widest disabled:opacity-0"
          >
            Cancel Duel / 撤销
          </button>
        </div>
      )}

      {/* Victory Screen */}
      {gameState.winner && (
        <div className="fixed inset-0 bg-emerald-950 flex flex-col items-center justify-center z-[100] text-center p-10 animate-in zoom-in duration-500">
          <div className="w-32 h-32 bg-white rounded-full flex items-center justify-center text-6xl mb-8 animate-bounce shadow-[0_0_80px_rgba(255,255,255,0.4)]">👑</div>
          <h1 className="text-7xl font-black text-white italic tracking-tighter mb-4">ASCENSION COMPLETE</h1>
          <p className="text-2xl text-emerald-200 font-bold mb-10 max-w-xl">{gameState.winner.name} 成功整合了全领域的基因序列，成为唯一的终极生命！</p>
          <button onClick={() => window.location.reload()} className="px-12 py-5 bg-white text-emerald-900 rounded-full font-black text-2xl hover:scale-110 active:scale-95 transition-all shadow-2xl">
            重新模拟生命演化
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
