import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseClient: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient {
  if (supabaseClient) {
    return supabaseClient;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase credentials. Please set SUPABASE_URL and SUPABASE_ANON_KEY in your environment variables.');
  }

  supabaseClient = createClient(supabaseUrl, supabaseKey);
  return supabaseClient;
}

export async function getAgentConfigFromStorage(filename: string = 'agent-config.json'): Promise<string | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .storage
      .from('agent-configs')
      .download(filename);

    if (error) {
      console.error('Error downloading agent config:', error);
      return null;
    }

    const text = await data.text();
    return text;
  } catch (error) {
    console.error('Error reading agent config:', error);
    return null;
  }
}

export async function uploadAgentConfig(config: string, filename: string = 'agent-config.json'): Promise<boolean> {
  try {
    const supabase = getSupabaseClient();
    console.log(`Uploading to Supabase: agent-configs/${filename}`);
    
    const { error } = await supabase
      .storage
      .from('agent-configs')
      .upload(filename, new Blob([config], { type: 'application/json' }), {
        upsert: true,
      });

    if (error) {
      console.error('Supabase upload error:', error);
      return false;
    }

    console.log(`Successfully uploaded ${filename} to agent-configs bucket`);
    return true;
  } catch (error) {
    console.error('Exception uploading agent config:', error);
    return false;
  }
}

export async function downloadDocxFromStorage(bucketName: string, filePath: string): Promise<Buffer | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .storage
      .from(bucketName)
      .download(filePath);

    if (error) {
      console.error('Error downloading document:', error);
      return null;
    }

    const arrayBuffer = await data.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (error) {
    console.error('Error reading document:', error);
    return null;
  }
}

export async function listBuckets(): Promise<any[] | null> {
  try {
    const supabase = getSupabaseClient();
    
    console.log('Supabase: Listing all storage buckets');
    
    const { data, error } = await supabase
      .storage
      .listBuckets();

    if (error) {
      console.error('Supabase error listing buckets:', {
        message: error.message,
        error: error
      });
      return null;
    }

    console.log(`Supabase: Found ${data?.length || 0} buckets:`, data?.map(b => b.name));
    return data;
  } catch (error) {
    console.error('Exception while listing buckets:', error);
    return null;
  }
}

export async function listFilesInBucket(bucketName: string, folder: string = ''): Promise<any[] | null> {
  try {
    const supabase = getSupabaseClient();
    
    console.log(`Supabase: Listing files in bucket="${bucketName}", folder="${folder}"`);
    
    const { data, error } = await supabase
      .storage
      .from(bucketName)
      .list(folder);

    if (error) {
      console.error('Supabase error listing files:', {
        message: error.message,
        error: error
      });
      return null;
    }

    console.log(`Supabase: Found ${data?.length || 0} files`);
    return data;
  } catch (error) {
    console.error('Exception while listing files:', error);
    return null;
  }
}

export async function uploadSourcesCache(sourcesCache: any, filename: string = 'sources-cache.json'): Promise<boolean> {
  try {
    const supabase = getSupabaseClient();
    const cacheJson = JSON.stringify(sourcesCache, null, 2);
    
    const { error } = await supabase
      .storage
      .from('agent-configs')
      .upload(filename, new Blob([cacheJson], { type: 'application/json' }), {
        upsert: true,
      });

    if (error) {
      console.error('Error uploading sources cache:', error);
      return false;
    }

    console.log(`Sources cache uploaded as ${filename}`);
    return true;
  } catch (error) {
    console.error('Error uploading sources cache:', error);
    return false;
  }
}

export async function getSourcesCache(filename: string = 'sources-cache.json'): Promise<any | null> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .storage
      .from('agent-configs')
      .download(filename);

    if (error) {
      console.log('No existing sources cache found');
      return null;
    }

    const text = await data.text();
    return JSON.parse(text);
  } catch (error) {
    console.log('Error reading sources cache:', error);
    return null;
  }
}
