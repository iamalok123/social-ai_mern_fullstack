import { Link } from "react-router-dom";
import { CHANNELS } from "../content/channels";
import { channelPath } from "../content/navigation";
import ChannelIcon from "../ui/ChannelIcon";
import { Container } from "../ui/Section";
import { POP_BG } from "../ui/styles";

export default function ChannelStrip() {
    return (
        <section aria-label="Supported networks">
            <Container>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {CHANNELS.map((channel) => (
                        <li key={channel.slug} className="last:col-span-2 sm:last:col-span-1">
                            <Link to={channelPath(channel.slug)} className={`on-pop flex items-center gap-3 rounded-2xl p-3 font-semibold text-night transition-transform hover:-translate-y-1 ${POP_BG[channel.color]}`}>
                                <ChannelIcon slug={channel.slug} className="size-11" />{channel.name}
                            </Link>
                        </li>
                    ))}
                </ul>
            </Container>
        </section>
    );
}
