# Project context

This workspace is the Vendaura POS frontend (`javari-web`). Its backend is the sibling `../javari-server` repository. The app is multi-market: products and categories belong to a `market_id`, and regular product requests are scoped to the signed-in user's market. For requests involving missing or transferred catalog data, inspect both repositories and preserve market isolation; do not treat `limit` on the current market's product endpoint as a cross-market import.

For GitHub pushes from this environment, use the existing SSH key at `~/.ssh/id_ed25519_javari_web` with `IdentitiesOnly=yes`; the SSH agent may not be available. Never read or print the private key.
