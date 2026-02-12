import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useGameState } from "../lib/gameState";
import Shop from "./Shop.tsx";
import { Coins, MapPin } from "lucide-react";
import { useEffect, useState } from "react";

export default function Game() {
  const { state, pedal, buyUpgrade, reset, rebirth } = useGameState();
  const progress = Math.min(1, state.distance / state.goalKm);
  const [celebrated, setCelebrated] = useState(false);

  useEffect(() => {
    if (!celebrated && state.distance >= state.goalKm) {
      setCelebrated(true);
    }
  }, [state.distance, state.goalKm, celebrated]);

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gradient-to-b from-blue-50 to-blue-100 rounded-lg">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Coins className="h-5 w-5 text-yellow-400" /> {state.money.toFixed(2)}
          </h2>
          <p className="text-sm text-muted-foreground">Money</p>
        </div>
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-sky-500" /> {state.distance.toFixed(2)} km
          </h2>
          <p className="text-sm text-muted-foreground">Distance ({state.goalKm} km goal — {state.goalName ?? 'NAHUI'})</p>
        </div>
        <div>
          <Button variant="outline" onClick={reset}>Reset</Button>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Pedal</CardTitle>
          <CardDescription>Click to pedal and earn money + distance</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <div className="w-full bg-muted rounded h-4 overflow-hidden relative">
            <div style={{ width: `${progress * 100}%` }} className="h-4 bg-gradient-to-r from-sky-400 to-green-400" />
            <span
              aria-hidden
              className="absolute z-10 text-2xl"
              style={{ left: `${progress * 100}%`, top: "50%", transform: "translate(-50%, -50%)" }}
            >
              🚲
            </span>
          </div>

          <Button
            size="lg"
            className="transform transition-transform active:scale-95 hover:scale-105 px-10 py-6 text-xl"
            onClick={pedal}
            aria-disabled={state.distance >= state.goalKm}
            disabled={false}
          >
            Pedal
          </Button>

          <div className="text-sm text-muted-foreground">
            <div>Per click: {state.perClickMoney.toFixed(2)}$</div>
            <div>Passive: {state.pps.toFixed(2)}$/s</div>
          </div>
        </CardContent>
      </Card>

      {celebrated && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg p-8 w-11/12 max-w-xl text-center">
            <h2 className="text-3xl font-bold mb-4">🎉 Goal reached: {state.goalName ?? "NX"}! 🎉</h2>
            <p className="mb-4">You travelled {state.distance.toFixed(2)} km — {state.goalKm} km goal achieved.</p>
            <div className="flex items-center justify-center gap-3 mb-4">
              <span className="text-4xl animate-bounce">🎊</span>
              <span className="text-4xl animate-pulse">✨</span>
              <span className="text-4xl animate-bounce">🎉</span>
            </div>
            <div className="flex items-center justify-center gap-4">
              <Button variant="default" onClick={() => setCelebrated(false)}>
                Close
              </Button>
              <Button variant="secondary" onClick={() => { rebirth(); setCelebrated(false); }}>
                Rebirth
              </Button>
              <Button variant="outline" onClick={reset}>
                Reset
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Shop</CardTitle>
            <CardDescription>Buy upgrades to earn more</CardDescription>
          </CardHeader>
          <CardContent>
            <Shop upgrades={state.upgrades} buyUpgrade={buyUpgrade} money={state.money} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stats</CardTitle>
            <CardDescription>Quick overview</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li>Money: {state.money.toFixed(2)}</li>
              <li>Distance: {state.distance.toFixed(2)} km</li>
              <li>Goal: {state.goalKm} km</li>
              <li>Progress: {(progress * 100).toFixed(2)}%</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
