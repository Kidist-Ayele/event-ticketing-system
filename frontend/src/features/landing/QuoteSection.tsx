import { ScrollReveal } from '../../components/motion/ScrollReveal';
import { Icon } from '../../components/ui/Icon';
import './QuoteSection.css';

export function QuoteSection() {
  return (
    <section className="quote-section" aria-label="Cinema quote">
      <div className="container">
        <div className="quote-rule" aria-hidden="true" />
        <ScrollReveal direction="up" className="quote-inner">
          <Icon name="format_quote" size={44} className="quote-mark" />
          <blockquote className="quote-text">
            &ldquo;When the lights dim in Addis, strangers become one audience—and every frame feels alive.&rdquo;
          </blockquote>
          <p className="quote-attrib">Reelora · Velvet &amp; Amber Cinema</p>
        </ScrollReveal>
        <div className="quote-rule" aria-hidden="true" />
      </div>
    </section>
  );
}
