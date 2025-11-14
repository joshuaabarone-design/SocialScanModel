import { storage } from "./storage";
import type { SocialConnection } from "@shared/schema";

const LINKEDIN_CLIENT_ID = process.env.LINKEDIN_CLIENT_ID || '';
const LINKEDIN_CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET || '';

/**
 * Check if a token is expired or will expire soon (within 5 minutes)
 */
export function isTokenExpired(connection: SocialConnection): boolean {
  if (!connection.tokenExpiry) {
    return false; // If no expiry is set, assume it's valid
  }
  
  const expiryTime = new Date(connection.tokenExpiry).getTime();
  const now = Date.now();
  const fiveMinutes = 5 * 60 * 1000;
  
  return expiryTime - now < fiveMinutes;
}

/**
 * Refresh a LinkedIn access token using the refresh token
 */
export async function refreshLinkedInToken(connection: SocialConnection): Promise<SocialConnection> {
  if (!connection.refreshToken) {
    throw new Error('No refresh token available');
  }

  try {
    const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: connection.refreshToken,
        client_id: LINKEDIN_CLIENT_ID,
        client_secret: LINKEDIN_CLIENT_SECRET,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('LinkedIn token refresh failed:', errorText);
      throw new Error('Failed to refresh LinkedIn token');
    }

    const tokenData = await response.json();
    const { access_token, expires_in, refresh_token } = tokenData;

    // Calculate new expiry
    const expiresAt = expires_in 
      ? new Date(Date.now() + expires_in * 1000)
      : null;

    // LinkedIn may rotate refresh tokens on each refresh
    // Use new refresh token if provided, otherwise keep existing one
    const newRefreshToken = refresh_token || connection.refreshToken;
    
    if (refresh_token && refresh_token !== connection.refreshToken) {
      console.log(`🔄 LinkedIn rotated refresh token for connection ${connection.id}`);
    }

    // Update connection with new token
    const updatedConnection: SocialConnection = {
      ...connection,
      accessToken: access_token,
      refreshToken: newRefreshToken,
      tokenExpiry: expiresAt,
    };

    // Save updated connection - ensure new refresh token is persisted
    await storage.updateSocialConnection(connection.id, {
      accessToken: access_token,
      refreshToken: newRefreshToken,
      tokenExpiry: expiresAt,
    });

    console.log(`✅ Successfully refreshed LinkedIn token for connection ${connection.id}`);
    return updatedConnection;
  } catch (error) {
    console.error('Error refreshing LinkedIn token:', error);
    throw error;
  }
}

/**
 * Refresh a Facebook access token
 * Note: Facebook's long-lived tokens last 60 days but don't have refresh tokens
 * We can exchange a short-lived token for a long-lived one
 */
export async function refreshFacebookToken(connection: SocialConnection): Promise<SocialConnection> {
  const FACEBOOK_APP_ID = process.env.FACEBOOK_APP_ID || '';
  const FACEBOOK_APP_SECRET = process.env.FACEBOOK_APP_SECRET || '';

  try {
    // Exchange for long-lived token
    const response = await fetch(
      `https://graph.facebook.com/v18.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${FACEBOOK_APP_ID}&client_secret=${FACEBOOK_APP_SECRET}&fb_exchange_token=${connection.accessToken}`
    );

    if (!response.ok) {
      throw new Error('Failed to refresh Facebook token');
    }

    const tokenData = await response.json();
    const { access_token, expires_in } = tokenData;

    const expiresAt = expires_in 
      ? new Date(Date.now() + expires_in * 1000)
      : null;

    // Update connection
    const updatedConnection: SocialConnection = {
      ...connection,
      accessToken: access_token,
      tokenExpiry: expiresAt,
    };

    await storage.updateSocialConnection(connection.id, {
      accessToken: access_token,
      tokenExpiry: expiresAt,
    });

    console.log(`✅ Successfully refreshed Facebook token for connection ${connection.id}`);
    return updatedConnection;
  } catch (error) {
    console.error('Error refreshing Facebook token:', error);
    throw error;
  }
}

/**
 * Automatically refresh a token if it's expired
 */
export async function ensureValidToken(connection: SocialConnection): Promise<SocialConnection> {
  if (!isTokenExpired(connection)) {
    return connection;
  }

  console.log(`🔄 Token expired or expiring soon for ${connection.platform}, refreshing...`);

  try {
    switch (connection.platform.toLowerCase()) {
      case 'linkedin':
        return await refreshLinkedInToken(connection);
      case 'facebook':
        return await refreshFacebookToken(connection);
      default:
        console.warn(`No refresh mechanism for platform: ${connection.platform}`);
        return connection;
    }
  } catch (error) {
    console.error(`Failed to refresh token for ${connection.platform}:`, error);
    throw new Error(`Token expired and refresh failed. Please reconnect your ${connection.platform} account.`);
  }
}
