<script lang="ts">
	import type { PageData, ActionData } from './$types';
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import {
		AlertCircle,
		BookOpenCheck,
		CheckCircle2,
		ClipboardList,
		FileQuestion,
		Hash,
		Lightbulb,
		ListChecks,
		LoaderCircle,
		Search,
		Sparkles,
		StickyNote,
		Wand2,
		X,
		Zap
	} from '@lucide/svelte';
	import { formatDate, studyKindLabel } from '$lib/utils';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let kind = $state<'reviewer' | 'summary' | 'quiz' | 'exam' | 'keywords'>('reviewer');
	let difficulty = $state<'easy' | 'standard' | 'challenge'>('standard');
	let examTime = $state('45');
	let examSections = $state<string[]>(['multiple_choice', 'true_false', 'identification', 'essay']);
	let department = $state(untrack(() => data.preset.department));
	let subject = $state(untrack(() => data.preset.subject));
	let topic = $state(untrack(() => data.preset.topic));
	let search = $state('');
	let selected = $state<string[]>(untrack(() => [...data.preset.notes]));
	let ownNotes = $state('');
	let submitting = $state(false);

	const kinds = [
		{ id: 'reviewer', label: 'Study reviewer', icon: ClipboardList, text: 'Structured key points, terms and self-checks.' },
		{ id: 'summary', label: 'Lesson summary', icon: BookOpenCheck, text: 'A tighter read of the main ideas across notes.' },
		{ id: 'quiz', label: 'Practice quiz', icon: FileQuestion, text: 'Multiple choice and true/false recall with answers.' },
		{ id: 'exam', label: 'Practice exam', icon: ClipboardList, text: 'Timed exam with objective, identification and essay sections.' },
		{ id: 'keywords', label: 'Keyword list', icon: Hash, text: 'Ranked terms with space to write definitions.' }
	] as const;

	const subjects = $derived(
		data.taxonomy.subjects.filter((item) => !department || item.department_id === department)
	);
	const topics = $derived(
		data.taxonomy.topics.filter(
			(item) => (!subject || item.subject_id === subject) && (!department || subjects.some((s) => s.id === item.subject_id))
		)
	);
	const visibleNotes = $derived(
		data.notes.filter((note) => {
			if (department && note.department_id !== department) return false;
			if (subject && note.subject_id !== subject) return false;
			if (topic && note.topic_id !== topic) return false;
			if (search.trim()) {
				const needle = search.toLowerCase();
				if (
					!note.title.toLowerCase().includes(needle) &&
					!note.summary.toLowerCase().includes(needle) &&
					!note.subject?.code.toLowerCase().includes(needle) &&
					!note.topic?.name.toLowerCase().includes(needle)
				)
					return false;
			}
			return true;
		})
	);
	const selectedNotes = $derived(
		selected.map((id) => data.notes.find((note) => note.id === id)).filter((note): note is (typeof data.notes)[number] => Boolean(note))
	);
	const canGenerate = $derived(selected.length > 0 || ownNotes.trim().length >= 80);

	const wordCount = $derived(
		selectedNotes.reduce(
			(sum, note) => sum + ((note as { content_text?: string | null }).content_text ?? note.summary ?? '').split(/\s+/).filter(Boolean).length,
			0
		) + ownNotes.split(/\s+/).filter(Boolean).length
	);
	const stepTwoDone = $derived(selected.length > 0 || ownNotes.trim().length >= 80);
	const kindLabel = $derived(studyKindLabel(kind));
	const KindIcon = $derived(kinds.find((item) => item.id === kind)?.icon ?? Sparkles);

	function onDepartmentChange() {
		subject = '';
		topic = '';
	}
	function onSubjectChange() {
		topic = '';
	}
	function selectVisible() {
		selected = [...new Set([...selected, ...visibleNotes.map((note) => note.id)])].slice(0, 8);
	}
	function clearSelected() {
		selected = [];
	}
	function removeSelected(id: string) {
		selected = selected.filter((item) => item !== id);
	}
</script>

<svelte:head><title>AI Study Lab · StudyHub</title></svelte:head>

<div class="lab page-stack" data-kind={kind}>
	<!-- Hero: a small machine that feeds paper in and prints study material out -->
	<section class="lab-hero">
		<div class="relative z-10 flex flex-col gap-3">
			<p class="lab-kicker"><i></i> AI study lab</p>
			<h1 class="display text-[2rem] leading-[1.05] text-white sm:text-5xl">Feed it notes.<br />Get study material back.</h1>
			<p class="max-w-[560px] text-[0.95rem] leading-relaxed text-[#bcd6ff]">
				Pick your sources, choose what to build, and the lab assembles it from your notes only. Nothing is made up from outside them.
			</p>
			<div class="mt-1 flex flex-wrap gap-2">
				<span class="lab-chip"><Zap size={13} /> mode <b>{kindLabel}</b></span>
				<span class="lab-chip">sources <b>{selected.length}</b>/8</span>
				<span class="lab-chip">≈ <b>{wordCount.toLocaleString()}</b> words</span>
				<a href="/study/history" class="lab-chip !no-underline hover:!bg-white/15">History →</a>
			</div>
		</div>
		<div class="lab-core" aria-hidden="true">
			<span class="feed" style="--d:0s;--y:-26px;--r:-12deg"></span>
			<span class="feed" style="--d:1.05s;--y:18px;--r:9deg"></span>
			<span class="feed" style="--d:2.1s;--y:-4px;--r:-4deg"></span>
			<span class="ring"></span>
			<span class="core"><Sparkles size={30} /></span>
			<span class="out"><i style="--d:0s"></i><i style="--d:.12s"></i><i style="--d:.24s"></i></span>
		</div>
	</section>

	{#if data.error}
		<div class="rounded-xl border-2 border-[#B42318] bg-[#FFF1EF] px-4 py-3 text-sm text-[#8f1c12]">{data.error}</div>
	{/if}
	{#if form && 'error' in form && form.error}
		<div class="flex items-start gap-2 rounded-xl border-2 border-[#B42318] bg-[#FFF1EF] px-4 py-3 text-sm font-semibold text-[#8f1c12]" role="alert">
			<AlertCircle size={17} class="mt-0.5 shrink-0" /> {form.error}
		</div>
	{/if}

	<ol class="lab-steps" aria-label="Progress">
		<li class="lab-step" data-done="true"><span class="n">1</span><span>Choose a mode</span></li>
		<li class="lab-step" data-done={stepTwoDone}><span class="n">2</span><span>Pick sources</span></li>
		<li class="lab-step" data-done={stepTwoDone}><span class="n">3</span><span>Build</span></li>
	</ol>

	<div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
		<form
			method="POST"
			action="?/generate"
			class="flex min-w-0 flex-col gap-5"
			use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					await update();
					submitting = false;
				};
			}}
		>
			<!-- 1 · mode -->
			<section class="card p-4 sm:p-5">
				<h2 class="font-display text-lg font-extrabold">What should the lab build?</h2>
				<div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
					{#each kinds as option (option.id)}
						<label class="mode-tile">
							<input type="radio" name="kind" value={option.id} bind:group={kind} class="sr-only" />
							<span class="ico"><option.icon size={18} /></span>
							<span class="text-[0.88rem] font-bold leading-tight">{option.label}</span>
							<span class="text-[0.72rem] leading-snug text-ink-soft">{option.text}</span>
						</label>
					{/each}
				</div>
			</section>

			<!-- 2 · sources -->
			<section class="card p-4 sm:p-5">
				<div class="flex flex-wrap items-center gap-2">
					<h2 class="font-display text-lg font-extrabold">Choose your sources</h2>
					<span class="chip chip-soft ml-auto !min-h-6 !text-[0.66rem]">{selected.length} / 8 selected</span>
				</div>

				<div class="mt-3 grid gap-2 sm:grid-cols-3">
					<label class="flex flex-col">
						<span class="label">Department</span>
						<select class="select" name="department_id" bind:value={department} onchange={onDepartmentChange}>
							<option value="">Any department</option>
							{#each data.taxonomy.departments as item (item.id)}
								<option value={item.id}>{item.short_name} · {item.name}</option>
							{/each}
						</select>
					</label>
					<label class="flex flex-col">
						<span class="label">Subject</span>
						<select class="select" name="subject_id" bind:value={subject} onchange={onSubjectChange}>
							<option value="">Any subject</option>
							{#each subjects as item (item.id)}
								<option value={item.id}>{item.code} · {item.name}</option>
							{/each}
						</select>
					</label>
					<label class="flex flex-col">
						<span class="label">Topic</span>
						<select class="select" name="topic_id" bind:value={topic}>
							<option value="">Any topic</option>
							{#each topics as item (item.id)}
								<option value={item.id}>{item.name}</option>
							{/each}
						</select>
					</label>
				</div>

				<label class="relative mt-3 block">
					<span class="sr-only">Search source notes</span>
					<Search size={16} class="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
					<input class="input !pl-9" type="search" bind:value={search} placeholder="Filter by title, subject code or topic…" />
				</label>

				<div class="mt-2 flex items-center justify-between text-[0.68rem]">
					<span class="text-ink-soft">{visibleNotes.length} notes shown</span>
					<span class="flex gap-3">
						<button type="button" class="font-bold text-violet hover:underline" onclick={selectVisible}>Select visible</button>
						{#if selected.length}<button type="button" class="font-bold text-ink-soft hover:underline" onclick={clearSelected}>Clear all</button>{/if}
					</span>
				</div>

				<div class="scroll-thin mt-2 max-h-[24rem] overflow-y-auto rounded-xl border-2 border-dashed border-ink/30 bg-paper p-2">
					{#if visibleNotes.length}
						<div class="grid gap-2 sm:grid-cols-2">
							{#each visibleNotes as note (note.id)}
								<label class="src-sheet">
									<input type="checkbox" name="note_ids" value={note.id} bind:group={selected} class="sr-only" />
									<span class="box" aria-hidden="true">✓</span>
									<span class="min-w-0 flex-1">
										<span class="flex flex-wrap items-center gap-1.5 font-mono text-[0.58rem] uppercase tracking-[0.06em] text-ink-faint">
											{note.subject?.code ?? 'Note'}{#if note.topic}<span>· {note.topic.name}</span>{/if}
											{#if note.visibility === 'private'}<span class="rounded bg-slate-200 px-1 text-slate-800">private</span>{/if}
										</span>
										<span class="mt-0.5 block text-[0.82rem] font-bold leading-snug">{note.title}</span>
										<span class="mt-0.5 line-clamp-2 block text-[0.7rem] text-ink-soft">{note.summary}</span>
									</span>
								</label>
							{/each}
						</div>
					{:else}
						<div class="p-6 text-center">
							<p class="text-sm font-bold">No notes match those filters</p>
							<p class="mt-1 text-[0.75rem] text-ink-soft">Try another subject or clear the search.</p>
						</div>
					{/if}
				</div>

				{#if selectedNotes.length}
					<div class="mt-3">
						<p class="label">Selected sources</p>
						<div class="flex flex-wrap gap-1.5">
							{#each selectedNotes as note (note.id)}
								<span class="chip !min-h-6 !text-[0.66rem]">
									{note.title.length > 42 ? note.title.slice(0, 42) + '…' : note.title}
									<button type="button" class="ml-0.5 rounded-full p-0.5 hover:bg-white/60" aria-label="Remove {note.title}" onclick={() => removeSelected(note.id)}>
										<X size={11} />
									</button>
								</span>
							{/each}
						</div>
					</div>
				{/if}
			</section>

			<!-- 3 · context & options -->
			<section class="card p-4 sm:p-5">
				<h2 class="font-display text-lg font-extrabold">Add context and tune it</h2>
				<p class="mt-1 text-[0.76rem] leading-relaxed text-ink-soft">
					Paste lecture notes or an instructor's correction. It is used only for this build.
				</p>

				<div class="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px]">
					<label class="flex flex-col">
						<span class="label">Your own notes (optional)</span>
						<textarea class="textarea min-h-[7rem]" name="own_notes" rows="5" bind:value={ownNotes} placeholder="Paste your own notes here. They are used only for this generation."></textarea>
					</label>
					<div class="flex flex-col gap-3">
						<label class="flex flex-col">
							<span class="label">Focus terms (optional)</span>
							<input class="input" type="text" name="focus" placeholder="e.g. 3NF, anomalies" />
						</label>
						{#if kind === 'quiz' || kind === 'exam'}
							<label class="flex flex-col">
								<span class="label">{kind === 'exam' ? 'Objective questions' : 'Questions'}</span>
								<select class="select" name="question_count">
									{#each [5, 8, 10, 12, 15] as count (count)}
										<option value={String(count)} selected={count === 8}>{count} questions</option>
									{/each}
								</select>
							</label>
						{:else}
							<input type="hidden" name="question_count" value="8" />
						{/if}
						{#if kind === 'exam'}
							<label class="flex flex-col">
								<span class="label">Time limit</span>
								<select class="select" name="exam_time" bind:value={examTime}>
									{#each [15, 30, 45, 60, 90] as minutes (minutes)}
										<option value={String(minutes)}>{minutes} minutes</option>
									{/each}
								</select>
							</label>
							<fieldset class="rounded-lg border border-ink/20 bg-paper p-2.5">
								<legend class="label !mb-1">Exam sections</legend>
								<div class="grid gap-1">
									{#each [{ value: 'multiple_choice', label: 'Multiple choice' }, { value: 'true_false', label: 'True / false' }, { value: 'identification', label: 'Identification' }, { value: 'essay', label: 'Essay' }] as section (section.value)}
										<label class="flex cursor-pointer items-center gap-2 text-[0.72rem] font-semibold">
											<input type="checkbox" name="exam_sections" value={section.value} bind:group={examSections} class="h-3.5 w-3.5 accent-[#08183A]" />
											{section.label}
										</label>
									{/each}
								</div>
								<span class="mt-1 block text-[0.62rem] leading-snug text-ink-soft">Multiple choice is always included. Essays are reviewed manually.</span>
							</fieldset>
						{/if}
						<label class="flex flex-col">
							<span class="label">Depth</span>
							<select class="select" name="difficulty" bind:value={difficulty}>
								<option value="easy">Foundation</option>
								<option value="standard">Standard</option>
								<option value="challenge">Challenge</option>
							</select>
							<span class="hint mt-1">Challenge pulls longer, denser passages.</span>
						</label>
					</div>
				</div>
			</section>

			<!-- Build dock: always within reach, shows what will happen -->
			<div class="build-dock">
				<div class="min-w-[9rem] flex-1">
					<p class="flex items-center gap-1.5 text-[0.78rem] font-bold">
						<KindIcon size={15} />
						{kindLabel}
						<span class="font-mono text-[0.66rem] font-semibold text-ink-soft">· {selected.length} source{selected.length === 1 ? '' : 's'} · ≈{wordCount.toLocaleString()} words</span>
					</p>
					<div class="dock-meter mt-1.5" role="progressbar" aria-label="Sources selected" aria-valuemin="0" aria-valuemax="8" aria-valuenow={selected.length}>
						<i style="width:{Math.max(canGenerate ? 12 : 0, (selected.length / 8) * 100)}%"></i>
					</div>
				</div>
				<button type="submit" class="btn btn-primary btn-lg w-full sm:w-auto" disabled={submitting || !canGenerate}>
					{#if submitting}
						<LoaderCircle size={17} class="animate-spin" /> Building…
					{:else}
						<Wand2 size={17} /> Generate {kindLabel.toLowerCase()}
					{/if}
				</button>
			</div>
			{#if !canGenerate}
				<p class="-mt-2 flex items-center gap-1.5 text-[0.72rem] text-ink-soft">
					<Lightbulb size={13} /> Pick at least one note, or paste 80+ characters of your own.
				</p>
			{/if}
		</form>

		<aside class="flex flex-col gap-4">
			<section>
				<p class="lab-kicker !text-ink-mid mb-2"><i></i> Recent builds</p>
				<div class="lab-log">
					{#if data.recent.length}
						{#each data.recent as generation (generation.id)}
							<a href="/study/{generation.id}">
								<span class="text-[#4dd8ff]">▸ {studyKindLabel(generation.kind)}</span>
								<span class="mt-0.5 block font-semibold leading-snug text-white">{generation.title}</span>
								<span class="block text-[0.62rem] text-[#8fb4e8]">{generation.subject?.code ?? ''} · {formatDate(generation.created_at)}</span>
							</a>
						{/each}
						<a href="/study/history" class="!border-0 font-bold text-[#4dd8ff]">view all history<span class="cursor"></span></a>
					{:else}
						<div class="px-4 py-5 text-[0.72rem]">
							<p class="font-bold text-white">▸ nothing built yet</p>
							<p class="mt-1 text-[#8fb4e8]">Your reviewers and quizzes will show up here<span class="cursor"></span></p>
						</div>
					{/if}
				</div>
			</section>

			<section class="rounded-xl border-2 border-ink bg-[var(--lab-soft)] p-4 transition-colors">
				<p class="flex items-center gap-1.5 text-[0.8rem] font-bold"><ListChecks size={15} /> Get better output</p>
				<ul class="mt-2 flex list-disc flex-col gap-1.5 pl-4 text-[0.72rem] leading-relaxed text-ink-soft">
					<li>Pick 2–4 focused notes instead of a whole subject.</li>
					<li>Add your instructor's corrections in your own notes.</li>
					<li>Use focus terms for the exact exam topic.</li>
					<li>Take the quiz twice; review only the misses.</li>
				</ul>
			</section>

			<div class="rounded-xl border-2 border-ink bg-paper-card p-4">
				<p class="flex items-center gap-1.5 text-[0.78rem] font-bold"><CheckCircle2 size={15} /> Private by default</p>
				<p class="mt-1 text-[0.7rem] leading-relaxed text-ink-soft">
					Outputs are labeled <strong class="text-violet">AI Generated</strong>, are visible only to you, and are built with a rule-based engine that never leaves this site. Check them against your class discussion.
				</p>
			</div>
		</aside>
	</div>
</div>

{#if submitting}
	<div class="lab-run lab" data-kind={kind} role="status" aria-live="polite">
		<div class="lab-run-card">
			<div class="run-scene" aria-hidden="true">
				<span class="sheet" style="--d:0s"></span>
				<span class="sheet" style="--d:.8s"></span>
				<span class="sheet" style="--d:1.6s"></span>
				<span class="scanner"></span>
				<span class="result"><i style="--d:0s"></i><i style="--d:.15s"></i><i style="--d:.3s"></i></span>
			</div>
			<p class="font-display text-xl font-extrabold text-white">Building your {kindLabel.toLowerCase()}</p>
			<div class="run-status mt-2">
				<span style="--d:0s">▸ reading your sources…</span>
				<span style="--d:2s">▸ extracting key terms…</span>
				<span style="--d:4s">▸ writing the questions…</span>
				<span style="--d:6s">▸ checking every answer…</span>
			</div>
		</div>
	</div>
{/if}
