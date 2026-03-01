export default function Header() {
    return (
        <div className="flex flex-col items-center text-center">
            <h1 className="text-7xl font-bold tracking-tight">
                <span className="bg-linear-to-br from-blue-300 via-indigo-400 to-violet-400 bg-clip-text text-transparent">Mind</span><span className="bg-linear-to-br from-rose-300 via-pink-400 to-orange-300 bg-clip-text text-transparent">Split</span>
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
                See the short-term and long-term impact of your decisions
            </p>
        </div>
    );
}