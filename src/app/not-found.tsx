import { Container, Eyebrow } from "@/components/ui/container";
import { LinkButton } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Container className="flex h-20 items-center">
        <Logo />
      </Container>
      <Container className="flex flex-1 flex-col justify-center py-16">
        <Eyebrow>404</Eyebrow>
        <h1 className="mt-4 text-headline font-semibold">
          This page is{" "}
          <span className="font-serif font-normal text-copper italic">not in print.</span>
        </h1>
        <p className="mt-4 max-w-md text-graphite">
          The page you are looking for does not exist or has moved.
        </p>
        <LinkButton href="/" variant="secondary" className="mt-8 self-start">
          Go to the homepage
        </LinkButton>
      </Container>
    </div>
  );
}
