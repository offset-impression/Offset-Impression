import { Container, Eyebrow } from "@/components/ui/container";
import { LinkButton } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { PageArt } from "@/components/site/page-art";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col overflow-hidden paper-grain">
      <Container className="flex h-20 items-center">
        <Logo />
      </Container>
      <Container className="relative flex flex-1 flex-col justify-center py-16">
        <PageArt
          kind="dieline"
          className="mb-8 h-44 w-56 md:absolute md:top-1/2 md:right-8 md:mb-0 md:h-72 md:w-96 md:-translate-y-1/2"
        />
        <Eyebrow>404</Eyebrow>
        <h1 className="mt-4 animate-rise text-headline font-semibold md:max-w-[55%]">
          This page is{" "}
          <span className="font-serif font-normal text-copper italic">not in print.</span>
        </h1>
        <p className="mt-4 max-w-md animate-rise text-graphite [animation-delay:100ms]">
          The page you are looking for does not exist or has moved.
        </p>
        <LinkButton href="/" variant="secondary" className="mt-8 self-start">
          Go to the homepage
        </LinkButton>
      </Container>
    </div>
  );
}
