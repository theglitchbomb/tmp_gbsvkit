<script lang="ts">
	import { audioManager } from '../../utils/audio.js';

	interface Props {
		onAccept: () => void;
		onCacheOut: () => void;
		playerPoints: number;
	}

	let { onAccept, onCacheOut, playerPoints }: Props = $props();

	function handleAccept() {
		audioManager.playSoundEffect('click', 0.3);
		onAccept();
	}

	function handleCacheOut() {
		audioManager.playSoundEffect('click', 0.3);
		onCacheOut();
	}

	// Start alarm when component mounts, stop when unmounts
	$effect(() => {
		// Start playing the alarm loop
		audioManager.playLoopingSound('alarmloop');

		// Cleanup function - stops alarm when component unmounts
		return () => {
			audioManager.stopLoopingSound('alarmloop');
		};
	});
</script>

<div class="flex h-full flex-col rounded-lg border-2 border-red-500 p-2">
	<!-- Header -->
	<div class="mb-3 text-center">
		<div class="font-bold tracking-wider text-red-500">⚠️ MATRIX DISARRAY ⚠️</div>
		<div class="font-mono text-xs tracking-wider text-red-400">SYSTEM OVERLOAD DETECTED</div>
	</div>

	<!-- Content -->
	<div class="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4">
		<!-- Warning message -->
		<div class="w-full rounded border border-red-500 bg-red-900/20 p-3">
			<div class="space-y-2 font-mono text-red-100">
				<div>
					<span class="font-bold text-red-400">WARNING:</span> Proceeding beyond Level 3 will destabilize
					the quantum matrix.
				</div>
				<div class="text-red-300">
					Consequence: An additional <span class="font-bold text-red-500">2-DAMAGE BOMB ORB</span> will
					be injected into your glitch rift.
				</div>
				<div class="text-xs text-red-400">
					This bomb will persist through Levels 4 through 7. Continue at your own risk.
				</div>
			</div>
		</div>

		<!-- Action buttons -->
		<div class="flex w-full gap-2">
			<button
				onclick={handleCacheOut}
				class="flex-1 rounded border-2 border-white px-4 py-3 text-center font-bold text-white transition-all hover:bg-white hover:text-black"
			>
				<div>CACHE OUT</div>
				<div class="text-xs opacity-75">(+{playerPoints} 👾)</div>
			</button>

			<button
				onclick={handleAccept}
				class="flex-1 rounded border-2 border-red-500 bg-red-900 px-4 py-3 text-center font-bold text-red-100 transition-all hover:bg-red-700"
			>
				<div>ACCEPT DISARRAY</div>
				<div class="text-xs opacity-75">CONTINUE PLAY</div>
			</button>
		</div>

		<!-- Footer -->
		<div class="text-center font-mono text-xs tracking-widest text-red-500 opacity-60">
			[LEVEL_3_MATRIX_BREACH_PROTOCOL]
		</div>
	</div>
</div>
