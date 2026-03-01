export default function Header() {
    return(
        <header className="flex w-full border-b border-zinc-200 bg-white px-6 py-5 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="mx-auto max-w-5xl justify-center items-center">
                <h1 className="text-9xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                    <span className="text-blue-300/90">Mind</span><span className="text-rose-400/90">Split</span>
                </h1>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    Explore your Rational & Emotional decision paths
                </p>
            </div>
        </header>
    )
}