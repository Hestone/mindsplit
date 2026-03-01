interface InputProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    isLoading?: boolean;
}

export default function InputCard({
    value,
    onChange,
    onSubmit,
    isLoading = false,
}: InputProps) {

    function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter"){
            onSubmit();
        }
    }

    return(
        <section className="w-full rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <label
                htmlFor="scenario-input"
                className="mb-2 block text-sm font-semibold text-zinc-700 dark:text-zinc-300"
            >
                Describe your scenario
            </label>
            <textarea
                id="scenario-input"
                rows={4}
                placeholder='e.g. "Should I quit my job to travel the world?"'
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isLoading}
            />
            <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-zinc-400 dark:text-zinc-600">
                    Press <kbd className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-xs dark:bg-zinc-800">Enter</kbd> or click Go
                </span>
                <button
                    onClick={onSubmit}
                    disabled={isLoading || value.trim() === ""}
                    className="rounded-xl bg-zinc-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
                >
                    {isLoading ? "Thinking…" : "Go"}
                </button>
            </div>
        </section>
    );
}