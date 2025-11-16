<script lang="ts">
	import { createInitialGameState, addStructuredLogEntry } from '../game/state.js';
	import { continueToMarketplace, cashOutPostLevel } from '../game/game.js';
	import { addOrbsToBag } from '../game/orbs.js';
	import GlitchHeader from './comps/GlitchHeader.svelte';
	import PlayerStatsSection from './comps/PlayerStatsSection.svelte';
	import ActionButtons from './comps/ActionButtons.svelte';
	import ProfitLossPanel from './comps/ProfitLossPanel.svelte';
	import OrbBagSection from './comps/OrbBagSection.svelte';
	import GameLogSection from './comps/GameLogSection.svelte';
	import MarketplaceView from './comps/MarketplaceView.svelte';
	import TabViewSelector from './comps/TabViewSelector.svelte';
	import MatrixDisarrayWarning from './comps/MatrixDisarrayWarning.svelte';

	let gameState = $state(createInitialGameState());

	// Active tab state for middle panel
	let activeTab = $state<'profit' | 'probability' | 'log' | 'shop'>('profit');

	// Matrix disarray warning state
	let showMatrixWarning = $state(false);

	// Screen shake state for bomb pulls
	let isShaking = $state(false);
	// Red flash overlay state for bomb pulls
	let showRedFlash = $state(false);

	function handleAcceptDisarray() {
		showMatrixWarning = false;
		gameState.matrixDisarrayActive = true;

		// Add the 2-damage bomb orb to the glitch rift
		addOrbsToBag(gameState.orbBag, 'bomb', 1, 2);

		// Log the matrix disarray activation
		addStructuredLogEntry(gameState, {
			type: 'system',
			data: {
				message: 'Matrix disarray accepted - 2-damage bomb added to glitch rift',
				level: 'warning'
			}
		});

		// Continue to marketplace and switch to shop tab
		continueToMarketplace(gameState);
		activeTab = 'shop';
	}

	function handleCacheOutFromWarning() {
		showMatrixWarning = false;
		cashOutPostLevel(gameState);
	}

	function handleEnterShopClick() {
		// Only show the matrix disarray warning once after level 3 completion
		// Check if we just completed level 3 and haven't shown the warning yet
		if (gameState.currentLevel === 3 && !gameState.matrixDisarrayActive) {
			showMatrixWarning = true;
		} else {
			// Otherwise, proceed directly to shop
			continueToMarketplace(gameState);
			activeTab = 'shop';
		}
	}

	// Watch for bomb pulls and trigger screen shake
	let previousLogLength = $state(0);
	$effect(() => {
		const logEntries = gameState.gameLog;
		const currentLength = logEntries.length;

		// Only check if a new entry was added
		if (currentLength > previousLogLength && currentLength > 0) {
			const lastEntry = logEntries[currentLength - 1];
			if (lastEntry.type === 'orb_pulled' && lastEntry.data.orbType === 'bomb') {
				// Trigger screen shake
				isShaking = true;
				setTimeout(() => {
					isShaking = false;
				}, 500); // Shake duration matches animation

				// Trigger red flash overlay
				showRedFlash = true;
				setTimeout(() => {
					showRedFlash = false;
				}, 300); // Flash duration
			}
			previousLogLength = currentLength;
		} else if (currentLength < previousLogLength) {
			// Log was cleared, reset tracking
			previousLogLength = currentLength;
		}
	});
</script>

<div
	class="flex h-full w-full flex-col justify-between gap-1 overflow-hidden p-1"
	class:shake={isShaking}
>
	<GlitchHeader {gameState} />
	<PlayerStatsSection {gameState} />
	<div class="flex min-h-0 flex-1 flex-col">
		{#if showMatrixWarning}
			<MatrixDisarrayWarning
				onAccept={handleAcceptDisarray}
				onCacheOut={handleCacheOutFromWarning}
				playerPoints={gameState.playerStats.points}
			/>
		{:else if activeTab === 'profit'}
			<ProfitLossPanel {gameState} />
		{:else if activeTab === 'probability'}
			<OrbBagSection {gameState} />
		{:else if activeTab === 'log'}
			<GameLogSection {gameState} />
		{:else if activeTab === 'shop'}
			<MarketplaceView {gameState} />
		{/if}
	</div>
	<ActionButtons {gameState} bind:activeTab onEnterShop={handleEnterShopClick} />
	<TabViewSelector bind:activeTab />

	{#if showRedFlash}
		<div class="red-flash-overlay"></div>
	{/if}
</div>

<style>
	.shake {
		animation: shake 0.5s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
	}

	@keyframes shake {
		10%,
		90% {
			transform: translate3d(-1px, 0, 0);
		}
		20%,
		80% {
			transform: translate3d(2px, 0, 0);
		}
		30%,
		50%,
		70% {
			transform: translate3d(-4px, 0, 0);
		}
		40%,
		60% {
			transform: translate3d(4px, 0, 0);
		}
	}

	.red-flash-overlay {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background-color: rgba(255, 0, 0, 0.3);
		pointer-events: none;
		animation: flash 0.3s ease-out;
		z-index: 9999;
	}

	@keyframes flash {
		0% {
			opacity: 0;
		}
		50% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
</style>
