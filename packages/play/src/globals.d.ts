declare function setTimeout(callback: () => void, delayMs: number): number;
declare function clearTimeout(timer: number | undefined): void;
declare function setInterval(callback: () => void, delayMs: number): number;
declare function clearInterval(timer: number | undefined): void;
declare function requestAnimationFrame(callback: () => void): number;
declare function cancelAnimationFrame(frame: number): void;

declare const performance: { now(): number };
declare const console: { error(message: string): void };
