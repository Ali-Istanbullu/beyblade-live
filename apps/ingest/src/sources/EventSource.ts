import type { GameEvent } from "@beyblade/shared";

export type EmitFn = (event: GameEvent) => Promise<void>;

/** M6: oyun motoru olayın TikTok'tan mı simülatörden mi geldiğini bilmez. */
export interface EventSource {
  readonly name: string;
  start(emit: EmitFn): Promise<void>;
  stop(): Promise<void>;
}
