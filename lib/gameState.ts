import { useCallback, useEffect, useRef, useState } from "react";

export type Upgrade = {
  id: string;
  name: string;
  level: number;
  baseCost: number;
  type: "click" | "passive" | "distance" | "autoclick" | "rebirth";
  effect: number; // additive effect per level
};

export type GameState = {
  money: number;
  distance: number; // in kilometers
  perClickMoney: number;
  perClickDistance: number; // km per click
  pps: number; // passive money per second
  cps: number; // clicks per second (autoclick)
  upgrades: Upgrade[];
  goalKm: number;
  goalName?: string;
  rebirths?: number;
};

const STORAGE_KEY = "bikeSim-v1";

const defaultUpgrades: Upgrade[] = [
  // very cheap starter upgrades
  { id: "water", name: "Water Bottle", level: 0, baseCost: 2, type: "click", effect: 0.25 },
  { id: "energy", name: "Energy Drink", level: 0, baseCost: 5, type: "click", effect: 0.5 },
  { id: "training", name: "Training Wheels", level: 0, baseCost: 3, type: "distance", effect: 0.005 },
  { id: "wind", name: "Windbreaker", level: 0, baseCost: 8, type: "passive", effect: 0.3 },

  // low tier
  { id: "tires", name: "Better Tires", level: 0, baseCost: 10, type: "click", effect: 0.75 },
  { id: "cleats", name: "Power Cleats", level: 0, baseCost: 15, type: "distance", effect: 0.01 },
  { id: "nutrition", name: "Nutrition Pack", level: 0, baseCost: 12, type: "click", effect: 1 },

  // mid tier
  { id: "saddle", name: "Comfort Saddle", level: 0, baseCost: 30, type: "passive", effect: 0.5 },
  { id: "pedals", name: "Lightweight Pedals", level: 0, baseCost: 25, type: "click", effect: 2 },
  { id: "gps", name: "GPS Route", level: 0, baseCost: 20, type: "distance", effect: 0.02 },

  // performance
  { id: "gears", name: "Precision Gears", level: 0, baseCost: 75, type: "click", effect: 1.5 },
  { id: "frame", name: "Lightweight Frame", level: 0, baseCost: 50, type: "passive", effect: 0.2 },
  { id: "stride", name: "Sprint Mode", level: 0, baseCost: 150, type: "distance", effect: 0.05 },

  // advanced
  { id: "assist", name: "Pedal Assist", level: 0, baseCost: 200, type: "click", effect: 5 },
  { id: "turbo", name: "Turbocharger", level: 0, baseCost: 300, type: "click", effect: 25 },
  { id: "team", name: "Team Support", level: 0, baseCost: 400, type: "passive", effect: 10 },

  // late game
  { id: "aero", name: "Aero Kit", level: 0, baseCost: 500, type: "passive", effect: 20 },
  { id: "coach", name: "Virtual Coach", level: 0, baseCost: 1200, type: "click", effect: 50 },
  { id: "caravan", name: "Support Caravan", level: 0, baseCost: 2000, type: "passive", effect: 100 },
  // autoclick starter
  { id: "autoclicker", name: "Basic Autoclicker", level: 0, baseCost: 20, type: "autoclick", effect: 0.2 },
  { id: "autoclicker2", name: "Advanced Autoclicker", level: 0, baseCost: 150, type: "autoclick", effect: 1 },
  // rebirth upgrades (unlocked after at least 1 rebirth)
  { id: "legacy", name: "Legacy Bonus", level: 0, baseCost: 0, type: "rebirth", effect: 0 },
];

const defaultState = (): GameState => ({
  money: 10, // give a small starting balance so players can buy starter upgrades
  distance: 0,
  perClickMoney: 2, // stronger default click to make early progress easier
  perClickDistance: 0.01, // 10 meters per pedal
  pps: 0,
  cps: 0,
  upgrades: defaultUpgrades,
  goalKm: 8000, // 8000 km target (China)
  goalName: "NX",
  rebirths: 0,
});

function computeDerived(state: GameState): GameState {
  let perClickMoney = 2; // base matches defaultState
  let perClickDistance = state.perClickDistance;
  let pps = 0;
  let cps = 0;

  for (const u of state.upgrades) {
    if (u.type === "click") {
      perClickMoney += u.level * u.effect;
    } else if (u.type === "passive") {
      pps += u.level * u.effect;
    } else if (u.type === "distance") {
      perClickDistance += u.level * u.effect;
    } else if (u.type === "autoclick") {
      cps += u.level * u.effect;
    } else if (u.type === "rebirth") {
      // rebirth upgrades can increase perClickMoney multiplicatively via effect (stored as percent)
      perClickMoney += perClickMoney * u.level * u.effect;
    }
  }

  // apply rebirth multiplier: each rebirth gives +10% perClick and +10% passive
  const rebirthCount = state.rebirths ?? 0;
  const mult = 1 + rebirthCount * 0.1;

  return { ...state, perClickMoney: Number((perClickMoney * mult).toFixed(6)), pps: Number((pps * mult).toFixed(6)), perClickDistance, cps };
}

export function useGameState() {
  const [state, setState] = useState<GameState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GameState>;
        const base = defaultState();
        const merged = { ...base, ...parsed } as GameState;
        return computeDerived(merged);
      }
    } catch (e) {
      // ignore
    }
    return defaultState();
  });

  const saveTimer = useRef<number | null>(null);

  const save = useCallback((s: GameState) => {
    if (saveTimer.current) {
      window.clearTimeout(saveTimer.current);
    }
    saveTimer.current = window.setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      saveTimer.current = null;
    }, 250);
  }, []);

  useEffect(() => {
    save(state);
  }, [state, save]);

  useEffect(() => {
    const id = setInterval(() => {
      setState((prev) => {
        // passive money + autoclick earnings (cps * perClickMoney)
        const clickEarnings = prev.cps * prev.perClickMoney;
        const clickDistance = prev.cps * prev.perClickDistance;
        const nextMoney = prev.money + prev.pps + clickEarnings;
        const nextDistance = prev.distance + clickDistance;
        const next = {
          ...prev,
          money: Number(nextMoney.toFixed(6)),
          distance: Number(nextDistance.toFixed(6)),
        };
        return computeDerived(next);
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const pedal = useCallback(() => {
    setState((prev) => {
      const next = {
        ...prev,
        money: Number((prev.money + prev.perClickMoney).toFixed(6)),
        distance: Number((prev.distance + prev.perClickDistance).toFixed(6)),
      };
      return computeDerived(next);
    });
  }, []);

  const buyUpgrade = useCallback((id: string) => {
    setState((prev) => {
      const upgrades = prev.upgrades.map((u) => ({ ...u }));
      const u = upgrades.find((x) => x.id === id);
      if (!u) return prev;
      const cost = Math.ceil(u.baseCost * Math.pow(1.15, u.level));
      if (prev.money < cost) return prev;
      const nextMoney = Number((prev.money - cost).toFixed(6));
      u.level += 1;
      const next = { ...prev, money: nextMoney, upgrades };
      return computeDerived(next);
    });
  }, []);

  const rebirth = useCallback(() => {
    setState((prev) => {
      if (prev.distance < prev.goalKm) return prev;
      const gained = 1; // one rebirth per reset
      const rebirths = (prev.rebirths ?? 0) + gained;
      // reset upgrades to base (levels 0)
      const resets = prev.upgrades.map((u) => ({ ...u, level: 0 }));
      const next: GameState = computeDerived({
        ...defaultState(),
        money: 10 + rebirths * 5,
        distance: 0,
        upgrades: resets,
        rebirths,
        goalKm: prev.goalKm,
        goalName: prev.goalName,
      });
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(defaultState());
  }, []);

  return { state, pedal, buyUpgrade, reset, rebirth, setState } as const;
}
