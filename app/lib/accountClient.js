export async function accountRequest(user, method = "GET", body) {
  const response = await fetch("/api/account", {
    method,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      ...(body && { "Content-Type": "application/json" }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error("Account request failed");
  if (response.status !== 204) return response.json();
}
