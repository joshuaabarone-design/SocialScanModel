import { Router, Request, Response } from "express";
import { storage } from "./storage";

const router = Router();

// OAuth configuration
const FACEBOOK_APP_ID = process.env.FACEBOOK_APP_ID || '';
const FACEBOOK_APP_SECRET = process.env.FACEBOOK_APP_SECRET || '';
const LINKEDIN_CLIENT_ID = process.env.LINKEDIN_CLIENT_ID || '';
const LINKEDIN_CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET || '';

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
  const scope = 'public_profile,email';
  const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?client_id=${FACEBOOK_APP_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scope}&state=${Math.random().toString(36).substring(7)}`;
  
  res.redirect(authUrl);
});

router.get('/facebook/callback', async (req: Request, res: Response) => {
  const { code, error } = req.query;

  if (error) {
    console.error('Facebook OAuth error:', error);
    return res.redirect('/connections?error=facebook_auth_failed');
  }

  if (!code || typeof code !== 'string') {
    return res.redirect('/connections?error=no_code');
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
  const scope = 'openid profile email';
  const state = Math.random().toString(36).substring(7);
  const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${LINKEDIN_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}&state=${state}`;
  
  res.redirect(authUrl);
});

router.get('/linkedin/callback', async (req: Request, res: Response) => {
  const { code, error } = req.query;

  if (error) {
    console.error('LinkedIn OAuth error:', error);
    return res.redirect('/connections?error=linkedin_auth_failed');
  }

  if (!code || typeof code !== 'string') {
    return res.redirect('/connections?error=no_code');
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
      : undefined;

    // Save connection
    await storage.createSocialConnection({
      platform: 'linkedin',
      username: profile.name || profile.email,
      accessToken: access_token,
      refreshToken: refresh_token,
      tokenExpiry: expiresAt,
      profileData: {
        id: profile.sub,
        name: profile.name,
        email: profile.email,
        picture: profile.picture,
      },
    });

    res.redirect('/connections?success=linkedin_connected');
  } catch (error) {
    console.error('Error in LinkedIn OAuth callback:', error);
    res.redirect('/connections?error=linkedin_connection_failed');
  }
});

export default router;
