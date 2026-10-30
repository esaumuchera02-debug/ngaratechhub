import { Link } from "@tanstack/react-router";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="group inline-flex flex-col leading-none" aria-label="Ngara Tech Hub home">
      <span className="text-lg font-extrabold tracking-tight md:text-xl">
        NgarA Tech HuB<span className="text-brand">.</span>
      </span>
      {!compact && (
        <span className="mt-0.5 text-[0.65rem] font-semibold tracking-wide text-brand">Accessories and Prints</span>
      )}
    </Link>
  );
}
