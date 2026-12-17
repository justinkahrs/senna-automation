import { useState, type FormEvent } from "react";
import { Box, Button, Checkbox, Container, FormControlLabel, Link, Stack, TextField, Typography } from "@mui/material";

export default function Newsletter() {
  const [state, setState] = useState<"idle" | "pending" | "success" | "error" | "limit">("idle");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "pending") return;
    const form = new FormData(event.currentTarget);
    setState("pending");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), consent: form.has("consent"), company: form.get("company") }),
      });
      setState(res.status === 202 ? "success" : res.status === 429 ? "limit" : "error");
    } catch { setState("error"); }
  }
  return (
    <Box component="section" id="newsletter" aria-labelledby="newsletter-title" sx={{ bgcolor: "background.default", py: { xs: 5, md: 7 } }}>
      <Container maxWidth="lg">
        <Stack direction={{ xs: "column", md: "row" }} spacing={{ xs: 3, md: 8 }} alignItems={{ md: "center" }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="overline" color="text.secondary">Senna newsletter</Typography>
            <Typography id="newsletter-title" component="h2" variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
              Get the next workflow guide
            </Typography>
            <Typography color="text.secondary">
              Which quote needs a second look? Who follows up on a missed booking?
              Each month, get a practical check you can try with the records you already keep.
            </Typography>
          </Box>
          <Box sx={{ flex: 1 }}>
            {state !== "success" && <Box component="form" onSubmit={submit} method="post" action="/api/newsletter">
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <TextField required type="email" name="email" label="Email address" autoComplete="email" fullWidth
                  slotProps={{ htmlInput: { maxLength: 254 } }} />
                <input hidden aria-hidden="true" autoComplete="off" name="company" tabIndex={-1} />
                <Button type="submit" disabled={state === "pending"} variant="contained" size="large" sx={{ px: 4 }}>
                  {state === "pending" ? "Subscribing…" : "Subscribe"}
                </Button>
              </Stack>
              <FormControlLabel sx={{ mt: 1, alignItems: "flex-start", mr: 0 }} control={<Checkbox required name="consent" sx={{ py: 0 }} />}
                label={<Typography component="span" variant="body2">Email me Senna’s monthly guide. I can unsubscribe anytime.</Typography>} />
            </Box>}
            <Typography role="status" aria-live="polite" sx={{ mt: 1 }} color={state === "success" ? "text.primary" : "error.main"}>
              {state === "success" && "Thanks! We received your request for the next guide."}
              {state === "limit" && "Please wait an hour and try again."}
              {state === "error" && "We couldn’t save your request. Check your address and try again."}
            </Typography>
            <Link variant="body2" color="inherit" href="/privacy">Privacy policy</Link>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
