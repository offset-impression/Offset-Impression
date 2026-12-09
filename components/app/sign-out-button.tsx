export function SignOutButton() {
  return (
    <form action="/auth/signout" method="post">
      <button type="submit" className="text-sm text-graphite underline-offset-4 hover:text-ink hover:underline">
        Log out
      </button>
    </form>
  );
}
