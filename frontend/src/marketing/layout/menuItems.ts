import { CHANNELS } from "../content/channels";
import { FEATURES } from "../content/features";
import { channelPath, featurePath } from "../content/navigation";

export const FEATURE_ITEMS = FEATURES.map((feature) => ({
    to: featurePath(feature.slug), name: feature.name, color: feature.color, icon: feature.icon,
}));

export const CHANNEL_ITEMS = CHANNELS.map((channel) => ({
    to: channelPath(channel.slug), name: channel.name, color: channel.color, slug: channel.slug,
}));
