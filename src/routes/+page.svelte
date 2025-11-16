<script>
	import { goto } from '$app/navigation';
</script>

<div class="flex flex-col items-center justify-center h-full w-full gap-8">
	<h1 class="text-6xl font-bold text-center">GLITCHBOMB</h1>
	<button
		onclick={() => goto('/play')}
		class="px-8 py-4 text-xl font-medium text-white border-2 border-white hover:bg-white hover:text-black rounded transition-colors"
	>
		PLAY
	</button>
</div>
