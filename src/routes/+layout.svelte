<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
	import { PUBLIC_CONVEX_URL } from '$env/static/public';
	import { setupConvex } from 'convex-svelte';
	import { audioManager } from '$lib/utils/audio.js';

	// Import sound assets
	import thepilotAac from '$lib/assets/sounds/thepilot.aac?url';
	import clickWav from '$lib/assets/sounds/click.wav?url';
	import click2Wav from '$lib/assets/sounds/click2.wav?url';
	import click3Wav from '$lib/assets/sounds/click3.wav?url';
	import buyWav from '$lib/assets/sounds/buy.wav?url';
	import pointsbarWav from '$lib/assets/sounds/pointsbar.wav?url';
	import bomb1Wav from '$lib/assets/sounds/bomb1.wav?url';
	import bomb2Wav from '$lib/assets/sounds/bomb2.wav?url';
	import alarmloopWav from '$lib/assets/sounds/alarmloop.wav?url';
	import endgameWav from '$lib/assets/sounds/endgame.wav?url';
	import levelupWav from '$lib/assets/sounds/levelup.wav?url';
	import nextlevelWav from '$lib/assets/sounds/nextlevel.wav?url';
	import multiplierWav from '$lib/assets/sounds/multiplier.wav?url';
	import specialpullWav from '$lib/assets/sounds/specialpull.wav?url';
	import graphup1Wav from '$lib/assets/sounds/graphup1.wav?url';
	import graphup2Wav from '$lib/assets/sounds/graphup2.wav?url';

	setupConvex(PUBLIC_CONVEX_URL);

	let { children } = $props();

	// Initialize audio system when app loads
	$effect(() => {
		// Only run in browser environment
		if (typeof window === 'undefined') return;

		// Initialize AudioContext immediately (no user interaction required)
		audioManager.initializeAudioContext();

		// Initialize background music (using AAC for better compression)
		audioManager.initializeBackgroundMusic(thepilotAac);

		// Preload all sound effects with Web Audio API
		// UI sounds
		audioManager.preloadSoundEffect('click', clickWav, 0.3);
		audioManager.preloadSoundEffect('click2', click2Wav, 0.3);
		audioManager.preloadSoundEffect('click3', click3Wav, 0.3);

		// Game action sounds
		audioManager.preloadSoundEffect('buy', buyWav, 0.4);
		audioManager.preloadSoundEffect('pointsbar', pointsbarWav, 0.3);

		// Bomb sounds
		audioManager.preloadSoundEffect('bomb1', bomb1Wav, 0.5);
		audioManager.preloadSoundEffect('bomb2', bomb2Wav, 0.5);

		// Looping alarm sound for matrix disarray
		audioManager.preloadLoopingSound('alarmloop', alarmloopWav, 0.2);

		// Special event sounds
		audioManager.preloadSoundEffect('endgame', endgameWav, 0.6);
		audioManager.preloadSoundEffect('levelup', levelupWav, 0.7);
		audioManager.preloadSoundEffect('nextlevel', nextlevelWav, 0.5);
		audioManager.preloadSoundEffect('multiplier', multiplierWav, 0.6);
		audioManager.preloadSoundEffect('specialpull', specialpullWav, 0.4);

		// Graph/stats sounds
		audioManager.preloadSoundEffect('graphup1', graphup1Wav, 0.4);
		audioManager.preloadSoundEffect('graphup2', graphup2Wav, 0.4);

		console.log('Audio system initialized - all sounds preloading');

		// Add global listeners to enable audio playback on first user interaction
		// This is required by browser autoplay policies for background music
		function handleFirstInteraction() {
			audioManager.enableAudioOnUserInteraction();
			audioManager.playBackgroundMusic();

			// Remove listeners after first interaction
			document.removeEventListener('click', handleFirstInteraction);
			document.removeEventListener('keydown', handleFirstInteraction);
			document.removeEventListener('touchstart', handleFirstInteraction);

			console.log('Background music started on user interaction');
		}

		document.addEventListener('click', handleFirstInteraction);
		document.addEventListener('keydown', handleFirstInteraction);
		document.addEventListener('touchstart', handleFirstInteraction);

		// Handle page visibility changes (auto-pause music when tab is hidden)
		function handleVisibilityChange() {
			const isVisible = !document.hidden;
			audioManager.handleVisibilityChange(isVisible);
		}

		document.addEventListener('visibilitychange', handleVisibilityChange);

		// Cleanup function
		return () => {
			audioManager.cleanup();
			document.removeEventListener('click', handleFirstInteraction);
			document.removeEventListener('keydown', handleFirstInteraction);
			document.removeEventListener('touchstart', handleFirstInteraction);
			document.removeEventListener('visibilitychange', handleVisibilityChange);
		};
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
