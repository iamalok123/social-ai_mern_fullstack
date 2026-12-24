import { SMALL_TOOLS } from "../content/home";
import Icon from "../ui/Icon";
import { order } from "../ui/order";
import Scene from "../ui/Scene";
import { Section } from "../ui/Section";
import { POP_BG } from "../ui/styles";

export default function SmallTools() {
    return (
        <Section title="Handy extras" className="pt-0 md:pt-0">
            <Scene>
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    {SMALL_TOOLS.map((tool, index) => (
                        <li key={tool.title} className="pop-in text-center" style={order(index)}>
                            <div className={`halftone flex aspect-square items-center justify-center rounded-3xl text-night ${POP_BG[tool.color]}`}>
                                <span className={tool.motion}><Icon name={tool.icon} className="size-16" /></span>
                            </div>
                            <h3 className="mt-3 text-lg font-semibold">{tool.title}</h3>
                        </li>
                    ))}
                </ul>
            </Scene>
        </Section>
    );
}
