
import TetrisGame from './components/TetrisGame';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="absolute top-0 left-0 w-full h-full -z-10 opacity-30">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600 rounded-full blur-[100px]" />
      </div>

      <header className="mb-8 text-center">
        <h1 className="text-5xl font-extrabold tracking-tighter title-glow">
          NEON <span className="text-purple-500">TETRIS</span>
        </h1>
        <p className="text-dim mt-2 font-medium tracking-widest">ADVANCED ARCADE INTERFACE</p>
      </header>

      <TetrisGame />

      <footer className="fixed bottom-4 right-6 text-dim text-base font-medium tracking-widest opacity-80">
        [AI코딩 세무회계학과 강지우]
      </footer>
    </main>
  );
}
