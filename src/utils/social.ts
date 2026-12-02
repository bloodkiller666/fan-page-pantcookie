export async function getTwitchFollowers() {
  const CLIENT_ID = process.env.TWITCH_CLIENT_ID;
  const CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET;
  const CHANNEL_LOGIN = process.env.TWITCH_CHANNEL_LOGIN || 'shurahiwa';

  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('Twitch credentials missing');
  }

  const authParams = new URLSearchParams({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    grant_type: 'client_credentials',
  });

  const tokenRes = await fetch(`https://id.twitch.tv/oauth2/token?${authParams}`, {
    method: 'POST',
    cache: 'no-store'
  });

  if (!tokenRes.ok) throw new Error('Error obtaining Twitch token');
  const { access_token } = await tokenRes.json();

  const userRes = await fetch(`https://api.twitch.tv/helix/users?login=${CHANNEL_LOGIN}`, {
    headers: {
      'Client-ID': CLIENT_ID,
      'Authorization': `Bearer ${access_token}`,
    },
  });

  if (!userRes.ok) throw new Error('Error obtaining Twitch user');
  const userData = await userRes.json();

  if (!userData.data || userData.data.length === 0) {
    throw new Error('Twitch user not found');
  }

  const broadcasterId = userData.data[0].id;

  const followRes = await fetch(`https://api.twitch.tv/helix/channels/followers?broadcaster_id=${broadcasterId}`, {
    headers: {
      'Client-ID': CLIENT_ID,
      'Authorization': `Bearer ${access_token}`,
    },
  });

  if (!followRes.ok) throw new Error('Error obtaining Twitch followers');
  const followData = await followRes.json();

  return followData.total;
}

export async function getYoutubeSubscribers() {
  const API_KEY = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
  const CHANNEL_ID = process.env.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID;

  if (!API_KEY || !CHANNEL_ID) return 0;

  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${CHANNEL_ID}&key=${API_KEY}`
  );
  const data = await res.json();
  if (data.items?.length > 0) {
    return parseInt(data.items[0].statistics.subscriberCount);
  }
  return 0;
}

export async function getDiscordMembers() {
  const DISCORD_INVITE_CODE = "UxvGN36qhX";
  const res = await fetch(`https://discord.com/api/v10/invites/${DISCORD_INVITE_CODE}?with_counts=true`);
  const data = await res.json();
  return Number(data.approximate_member_count) || 0;
}
