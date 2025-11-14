import { Router, Request, Response } from "express";
import { storage } from "./storage";
import crypto from "crypto";

const router = Router();

// OAuth configuration
const FACEBOOK_APP_ID = process.env.FACEBOOK_APP_ID || '';
const FACEBOOK_APP_SECRET = process.env.FACEBOOK_APP_SECRET || '';
const LINKEDIN_CLIENT_ID = process.env.LINKEDIN_CLIENT_ID || '';
const LINKEDIN_CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET || '';

// In-memory state storage for CSRF protection (in production, use Redis or session store)
const oauthStates = new Map<string, { created: number; platform: string }>();

// Clean up expired states (older than 10 minutes)
setInterval(() => {
  const now = Date.now();
  const entries = Array.from(oauthStates.entries());
  for (const [state, data] of entries) {
    if (now - data.created > 10 * 60 * 1000) {
      oauthStates.delete(state);
    }
  }
}, 60 * 1000); // Run every minute

// Generate secure random state for CSRF protection
function generateState(platform: string): string {
  const state = crypto.randomBytes(32).toString('hex');
  oauthStates.set(state, { created: Date.now(), platform });
  return state;
}

// Validate state parameter
function validateState(state: string, expectedPlatform: string): boolean {
  const stateData = oauthStates.get(state);
  if (!stateData) {
    return false;
  }
  
  // Check if state is for the correct platform and not expired
  const isValid = stateData.platform === expectedPlatform && 
                  (Date.now() - stateData.created) < 10 * 60 * 1000;
  
  // Delete state after use (one-time use)
  oauthStates.delete(state);
  
  return isValid;
}

// Get the base URL for callbacks
function getCallbackURL(req: Request, platform: string): string {
  const protocol = req.get('x-forwarded-proto') || req.protocol;
  const host = req.get('host');
  return `${protocol}://${host}/auth/${platform}/callback`;
}

// Facebook OAuth Routes
router.get('/facebook', (req: Request, res: Response) => {
  if (!FACEBOOK_APP_ID) {
    return res.status(500).send('Facebook OAuth not configured. Please set FACEBOOK_APP_ID and FACEBOOK_APP_SECRET environment variables.');
  }

  const redirectUri = getCallbackURL(req, 'facebook');
  const state = generateState('facebook');
  const scope = 'public_profile,email';
  const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?client_id=${FACEBOOK_APP_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scope}&state=${state}`;
  
  res.redirect(authUrl);
});

router.get('/facebook/callback', async (req: Request, res: Response) => {
  const { code, error, state } = req.query;

  if (error) {
    console.error('Facebook OAuth error:', error);
    return res.redirect('/connections?error=facebook_auth_failed');
  }

  if (!code || typeof code !== 'string') {
    return res.redirect('/connections?error=no_code');
  }

  // Validate state parameter for CSRF protection
  if (!state || typeof state !== 'string' || !validateState(state, 'facebook')) {
    console.error('Invalid or expired state parameter');
    return res.redirect('/connections?error=invalid_state');
  }

  try {
    const redirectUri = getCallbackURL(req, 'facebook');
    
    // Exchange code for access token
    const tokenResponse = await fetch(
      `https://graph.facebook.com/v18.0/oauth/access_token?client_id=${FACEBOOK_APP_ID}&client_secret=${FACEBOOK_APP_SECRET}&code=${code}&redirect_uri=${encodeURIComponent(redirectUri)}`
    );

    if (!tokenResponse.ok) {
      throw new Error('Failed to exchange code for token');
    }

    const tokenData = await tokenResponse.json();
    const { access_token, expires_in } = tokenData;

    // Get user profile
    const profileResponse = await fetch(
      `https://graph.facebook.com/me?fields=id,name,email,picture&access_token=${access_token}`
    );

    if (!profileResponse.ok) {
      throw new Error('Failed to fetch user profile');
    }

    const profile = await profileResponse.json();

    // Calculate token expiry
    const expiresAt = expires_in 
      ? new Date(Date.now() + expires_in * 1000)
      : undefined;

    // Save connection
    await storage.createSocialConnection({
      platform: 'facebook',
      username: profile.name || profile.id,
      accessToken: access_token,
      tokenExpiry: expiresAt,
      profileData: {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        picture: profile.picture?.data?.url,
      },
    });

    res.redirect('/connections?success=facebook_connected');
  } catch (error) {
    console.error('Error in Facebook OAuth callback:', error);
    res.redirect('/connections?error=facebook_connection_failed');
  }
});

// LinkedIn OAuth Routes
router.get('/linkedin', (req: Request, res: Response) => {
  if (!LINKEDIN_CLIENT_ID) {
    return res.status(500).send('LinkedIn OAuth not configured. Please set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET environment variables.');
  }

  const redirectUri = getCallbackURL(req, 'linkedin');
  const state = generateState('linkedin');
  // Request offline_access scope to get refresh token
  const scope = 'openid profile email offline_access';
  const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${LINKEDIN_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}&state=${state}`;
  
  res.redirect(authUrl);
});

router.get('/linkedin/callback', async (req: Request, res: Response) => {
  const { code, error, state } = req.query;

  if (error) {
    console.error('LinkedIn OAuth error:', error);
    return res.redirect('/connections?error=linkedin_auth_failed');
  }

  if (!code || typeof code !== 'string') {
    return res.redirect('/connections?error=no_code');
  }

  // Validate state parameter for CSRF protection
  if (!state || typeof state !== 'string' || !validateState(state, 'linkedin')) {
    console.error('Invalid or expired state parameter');
    return res.redirect('/connections?error=invalid_state');
  }

  try {
    const redirectUri = getCallbackURL(req, 'linkedin');
    
    // Exchange code for access token
    const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: LINKEDIN_CLIENT_ID,
        client_secret: LINKEDIN_CLIENT_SECRET,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('LinkedIn token exchange failed:', errorText);
      throw new Error('Failed to exchange code for token');
    }

    const tokenData = await tokenResponse.json();
    const { access_token, expires_in, refresh_token } = tokenData;

    // Ensure refresh token was received (required for token refresh)
    if (!refresh_token) {
      console.warn('⚠️ LinkedIn did not return a refresh token. Ensure offline_access scope is requested.');
    }

    // Get user profile using OpenID Connect
    const profileResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: {
        'Authorization': `Bearer ${access_token}`,
      },
    });

    if (!profileResponse.ok) {
      throw new Error('Failed to fetch user profile');
    }

    const profile = await profileResponse.json();

    // Calculate token expiry
    const expiresAt = expires_in 
      ? new Date(Date.now() + expires_in * 1000)
      : null;

    // Save connection with refresh token
    await storage.createSocialConnection({
      platform: 'linkedin',
      username: profile.name || profile.email,
      accessToken: access_token,
      refreshToken: refresh_token || null,
      tokenExpiry: expiresAt,
      profileData: {
        id: profile.sub,
        name: profile.name,
        email: profile.email,
        picture: profile.picture,
      },
    });

    console.log(`✅ LinkedIn connection stored successfully${refresh_token ? ' with refresh token' : ' (no refresh token)'}`);
    res.redirect('/connections?success=linkedin_connected');
  } catch (error) {
    console.error('Error in LinkedIn OAuth callback:', error);
    res.redirect('/connections?error=linkedin_connection_failed');
  }
});

export default router;
