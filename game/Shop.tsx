import React from "react";
import { Button } from "@/components/ui/button";
import { Upgrade } from "../lib/gameState";

export default function Shop({
  upgrades,
  buyUpgrade,
  money,
}: {
  upgrades: Upgrade[];
  buyUpgrade: (id: string) => void;
  money: number;
}) {
  const sorted = [...upgrades].sort((a, b) => a.baseCost - b.baseCost);

  return (
    <div className="space-y-3">
      {sorted.map((u) => {
        const cost = Math.ceil(u.baseCost * Math.pow(1.15, u.level));
        return (
          <div key={u.id} className="flex items-center justify-between p-3 rounded border hover:shadow-md transition-shadow">
            <div>
              <div className="font-semibold">{u.name}</div>
              <div className="text-sm text-muted-foreground">Level: {u.level}</div>
              <div className="text-sm text-muted-foreground">
                Effect: +{u.effect}
                {u.type === "click" ? "$/click" : u.type === "passive" ? "$/s" : "km/click"}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-lg font-medium">{cost}$</div>
              <Button variant={money < cost ? 'ghost' : 'default'} disabled={money < cost} onClick={() => buyUpgrade(u.id)}>
                Buy
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
