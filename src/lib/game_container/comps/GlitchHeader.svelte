<script lang="ts">
	import { tweened } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { goto } from '$app/navigation';
	import { saveGlitchbytes, claimFreeBytes } from '../../game/state';
	import type { GameState } from '../../game/types';

	interface Props {
		gameState: GameState;
	}

	let { gameState }: Props = $props();

	// Track previous value to detect increase/decrease
	let previousGlitchBytes = $state(gameState.playerStats.glitchbytes);
	let animationColor = $state<'neutral' | 'increase' | 'decrease'>('neutral');

	// Animated glitch bytes counter
	const animatedGlitchBytes = tweened(gameState.playerStats.glitchbytes, {
		duration: 800,
		easing: cubicOut
	});

	function handleClaimBytes() {
		const newAmount = claimFreeBytes(gameState.playerStats.glitchbytes);
		gameState.playerStats.glitchbytes = newAmount;
	}

	function resetGlitchbytes() {
		gameState.playerStats.glitchbytes = 0;
		saveGlitchbytes(0);
	}

	function claimGlitchbytes() {
		gameState.playerStats.glitchbytes = 1000;
		saveGlitchbytes(1000);
	}

	// Save glitchbytes whenever they change
	$effect(() => {
		saveGlitchbytes(gameState.playerStats.glitchbytes);
	});

	// Update animated glitch bytes when value changes
	$effect(() => {
		const currentValue = gameState.playerStats.glitchbytes;

		// Skip comparison on initial load (when both values are the same initially)
		if (previousGlitchBytes !== currentValue) {
			// Determine color based on change direction
			if (currentValue > previousGlitchBytes) {
				animationColor = 'increase';
			} else if (currentValue < previousGlitchBytes) {
				animationColor = 'decrease';
			}

			// Reset color after animation completes
			setTimeout(() => {
				animationColor = 'neutral';
			}, 800); // Match animation duration
		}

		// Update previous value and start animation
		previousGlitchBytes = currentValue;
		animatedGlitchBytes.set(currentValue);
	});

	const canClaimBytes = $derived(gameState.playerStats.glitchbytes < 100);
</script>

<div class="rounded-lg border border-white p-1">
	<div class="flex items-center justify-between gap-1">
		<button
			onclick={() => goto('/')}
			class="flex aspect-square min-h-[48px] items-center justify-center rounded border border-white p-3 text-2xl font-medium text-white transition-colors hover:bg-white hover:text-black"
		>
			←
		</button>
		<div class="flex flex-col items-center justify-center gap-0">
			<div
				class="flex items-center justify-center gap-1 text-2xl font-bold {animationColor ===
				'increase'
					? 'text-green-400'
					: animationColor === 'decrease'
						? 'text-red-400'
						: 'text-white'}"
			>
				{Math.round($animatedGlitchBytes)}<span class="text-2xl">👾</span>
			</div>
			<div class="text-[10px] text-white">MOONROCKS</div>
		</div>
		<div class="flex min-h-[48px] flex-col gap-1">
			<button
				onclick={claimGlitchbytes}
				class="flex flex-1 items-center justify-center rounded border border-green-400 px-3 py-1 text-sm font-medium text-green-400 transition-colors hover:bg-green-400 hover:text-black"
			>
				CLAIM
			</button>
			<button
				onclick={resetGlitchbytes}
				class="flex flex-1 items-center justify-center rounded border border-red-400 px-3 py-1 text-sm font-medium text-red-400 transition-colors hover:bg-red-400 hover:text-black"
			>
				RESET
			</button>
		</div>
	</div>
</div>
