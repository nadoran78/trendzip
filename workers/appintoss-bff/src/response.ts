export function createErrorResponse(
  status: number,
  code: string,
  message: string,
): Response {
  return Response.json(
    {
      success: false,
      data: null,
      error: {
        code,
        message,
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export function copyUpstreamResponse(response: Response): Response {
  const headers = new Headers();
  const contentType = response.headers.get("Content-Type");

  if (contentType) {
    headers.set("Content-Type", contentType);
  }

  if (response.ok) {
    headers.set("Cache-Control", "public, max-age=0");
  } else {
    headers.set("Cache-Control", "no-store");
  }

  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}
