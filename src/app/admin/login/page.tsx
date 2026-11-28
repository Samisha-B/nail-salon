import LoginForm from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FFFCF4] px-5">
      <div className="w-full max-w-sm rounded-2xl bg-[#BFA2DC]/20 p-8">
        <h1 className="mb-1 font-serif text-3xl text-[#4A355B]">Jia&apos;s Nailroom</h1>
        <p className="mb-6 text-sm text-[#4A355B]/70">Owner login</p>
        <LoginForm initialError={error === "denied" ? "This account is not allowed here." : undefined} />
      </div>
    </div>
  );
}
