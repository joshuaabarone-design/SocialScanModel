import type { SocialConnection } from "@shared/schema";

export interface ProfileData {
  id?: string;
  name?: string;
  email?: string;
  username?: string;
  headline?: string;
  bio?: string;
  location?: string;
  picture?: string;
  rawData?: any;
}

export async function fetchFacebookProfile(accessToken: string): Promise<ProfileData> {
  try {
    const response = await fetch(
      `https://graph.facebook.com/me?fields=id,name,picture,hometown,location&access_token=${accessToken}`
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.error?.message || '';
      
      if (
        response.status === 401 || 
        response.status === 403 ||
        errorMessage.toLowerCase().includes('invalid oauth') ||
        errorMessage.toLowerCase().includes('access token') ||
        errorMessage.toLowerCase().includes('expired') ||
        errorMessage.toLowerCase().includes('malformed')
      ) {
        throw new Error('EXPIRED_TOKEN');
      }
      if (response.status === 429) {
        throw new Error('RATE_LIMIT');
      }
      throw new Error(errorMessage || `Facebook API error: ${response.status}`);
    }

    const data = await response.json();

    return {
      id: data.id,
      name: data.name,
      picture: data.picture?.data?.url,
      location: data.location?.name || data.hometown?.name,
    };
  } catch (error) {
    console.error("Error fetching Facebook profile:", error);
    if (error instanceof Error && (error.message === 'EXPIRED_TOKEN' || error.message === 'RATE_LIMIT')) {
      throw error;
    }
    throw new Error(
      `Failed to fetch Facebook profile: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

export async function fetchLinkedInProfile(accessToken: string): Promise<ProfileData> {
  try {
    const response = await fetch('https://api.linkedin.com/v2/me', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.message || '';
      
      if (
        response.status === 401 || 
        response.status === 403 ||
        errorMessage.toLowerCase().includes('invalid') ||
        errorMessage.toLowerCase().includes('access token') ||
        errorMessage.toLowerCase().includes('expired') ||
        errorMessage.toLowerCase().includes('unauthorized')
      ) {
        throw new Error('EXPIRED_TOKEN');
      }
      if (response.status === 429) {
        throw new Error('RATE_LIMIT');
      }
      throw new Error(errorMessage || `LinkedIn API error: ${response.status}`);
    }

    const profileData = await response.json();

    const firstName = profileData.localizedFirstName || '';
    const lastName = profileData.localizedLastName || '';
    const name = `${firstName} ${lastName}`.trim();

    return {
      id: profileData.id,
      name: name || undefined,
      headline: profileData.localizedHeadline,
    };
  } catch (error) {
    console.error("Error fetching LinkedIn profile:", error);
    if (error instanceof Error && (error.message === 'EXPIRED_TOKEN' || error.message === 'RATE_LIMIT')) {
      throw error;
    }
    throw new Error(
      `Failed to fetch LinkedIn profile: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

export async function fetchSocialMediaProfile(
  connection: SocialConnection
): Promise<ProfileData> {
  switch (connection.platform.toLowerCase()) {
    case 'facebook':
      return await fetchFacebookProfile(connection.accessToken);
    case 'linkedin':
      return await fetchLinkedInProfile(connection.accessToken);
    default:
      throw new Error(`Unsupported platform: ${connection.platform}`);
  }
}

export function formatProfileDataForAgent(profileData: ProfileData, platform: string): string {
  const parts = [
    `=== ${platform.toUpperCase()} PROFILE DATA ===`,
    profileData.name && `Name: ${profileData.name}`,
    profileData.headline && `Headline: ${profileData.headline}`,
    profileData.bio && `Bio: ${profileData.bio}`,
    profileData.location && `Location: ${profileData.location}`,
    profileData.username && `Username: @${profileData.username}`,
    '',
    'Note: This data was retrieved directly from the user\'s social media account with their permission.',
  ].filter(Boolean);

  return parts.join('\n');
}
