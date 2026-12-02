export async function GET(): Promise<Response> {
  return Response.json(
    {
      ok: true,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
