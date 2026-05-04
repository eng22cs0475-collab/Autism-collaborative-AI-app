import io
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from django.utils import timezone

class ReportGenerator:
    """
    Generates a PDF report for a speech therapy session including pictorial graphs,
    feedbacks, missing phonemes, and accuracy per attempt.
    """

    def generate_session_report(self, session, attempts):
        buffer = io.BytesIO()
        
        # Ensure distinct attempts are sorted
        attempts = list(attempts.order_by('timestamp'))
        
        with PdfPages(buffer) as pdf:
            # --- PAGE 1: Summary & Metrics Overview ---
            fig_sum = plt.figure(figsize=(8.5, 11))
            fig_sum.clf()
            
            # Title
            fig_sum.text(0.5, 0.95, f"Speech Therapy Progress Report", fontsize=24, fontweight='bold', ha='center')
            fig_sum.text(0.5, 0.90, f"Patient: {session.patient.user.get_full_name() or session.patient.user.username}", fontsize=16, ha='center')
            fig_sum.text(0.5, 0.86, f"Session ID: {session.id} | Date: {timezone.localtime(session.start_time).strftime('%Y-%m-%d %I:%M %p')}", fontsize=12, color='gray', ha='center')
            
            # Overall Stats
            fig_sum.text(0.1, 0.75, "-- Overall Outcomes --", fontsize=16, fontweight='bold')
            total_words = len([a for a in attempts if not a.is_skipped and a.prompt.difficulty_level == 1])
            total_sentences = len([a for a in attempts if not a.is_skipped and a.prompt.difficulty_level == 2])
            total_paragraphs = len([a for a in attempts if not a.is_skipped and a.prompt.difficulty_level == 3])
            
            fig_sum.text(0.15, 0.70, f"Average Session Accuracy: {session.avg_accuracy:.1f}%", fontsize=14)
            fig_sum.text(0.15, 0.65, f"Words Attempted: {total_words}", fontsize=14)
            fig_sum.text(0.15, 0.60, f"Sentences Attempted: {total_sentences}", fontsize=14)
            fig_sum.text(0.15, 0.55, f"Paragraphs Attempted: {total_paragraphs}", fontsize=14)
            fig_sum.text(0.15, 0.50, f"Distress/Stress Events: {session.stress_events}", fontsize=14)
            
            # Draw a summary bar chart
            ax1 = fig_sum.add_axes([0.15, 0.15, 0.7, 0.25])
            categories = ['Words', 'Sentences', 'Paragraphs']
            counts = [total_words, total_sentences, total_paragraphs]
            ax1.bar(categories, counts, color=['#3b82f6', '#10b981', '#f59e0b'])
            ax1.set_ylabel('Count')
            ax1.set_title('Exercise Types Attempted')
            
            pdf.savefig(fig_sum)
            plt.close()
            
            # --- PAGE 2: Attempt Progression Chart & Details ---
            if attempts:
                fig_prog = plt.figure(figsize=(8.5, 11))
                ax2 = fig_prog.add_axes([0.1, 0.65, 0.8, 0.25])
                
                x = list(range(1, len(attempts) + 1))
                y = [a.accuracy_score for a in attempts]
                
                ax2.plot(x, y, marker='o', linestyle='-', color='#8b5cf6', markersize=8)
                ax2.axhline(y=session.avg_accuracy, color='gray', linestyle='--', label=f'Avg ({session.avg_accuracy:.1f}%)')
                ax2.set_xlabel('Attempt Number')
                ax2.set_ylabel('Accuracy (%)')
                ax2.set_title('Accuracy Progression Over Session')
                ax2.set_ylim(0, 105)
                ax2.legend()
                
                import textwrap
                # Feedback & Insights Text Block
                y_text = 0.55
                fig_prog.text(0.1, y_text, "Detailed Attempt Feedback (LLM Insights & Clinical Alerts):", fontsize=16, fontweight='bold')
                y_text -= 0.04
                
                # Bbox styles for different types of alerts/tips
                super_tip_bbox = dict(boxstyle="round,pad=0.5", fc="#fef3c7", ec="#f59e0b", lw=1.5)
                repetition_bbox = dict(boxstyle="round,pad=0.5", fc="#fef2f2", ec="#fca5a5", lw=1)
                distress_bbox = dict(boxstyle="round,pad=0.5", fc="#faf5ff", ec="#e9d5ff", lw=1)
                
                for i, att in enumerate(attempts[-5:]):  # Let's show up to last 5, and paginate
                    if y_text < 0.2:
                        pdf.savefig(fig_prog)
                        plt.close(fig_prog)
                        fig_prog = plt.figure(figsize=(8.5, 11))
                        y_text = 0.9
                        fig_prog.text(0.1, y_text, "Detailed Attempt Feedback (Cont.):", fontsize=16, fontweight='bold')
                        y_text -= 0.04
                        
                    # Level label
                    level_name = "Word" if att.prompt.difficulty_level == 1 else "Sentence" if att.prompt.difficulty_level == 2 else "Paragraph"
                    
                    # Group title
                    attempt_num = len(attempts) - len(attempts[-5:]) + i + 1
                    fig_prog.text(0.1, y_text, f"Attempt #{attempt_num} (Level {att.prompt.difficulty_level}: {level_name})", fontsize=12, fontweight='bold', color='#1e293b')
                    y_text -= 0.025
                    
                    # Prompt & Accuracy
                    fig_prog.text(0.12, y_text, f"Prompt: '{att.prompt.text}' | Accuracy: {att.accuracy_score}%", fontsize=10, color='#334155')
                    y_text -= 0.03
                    
                    if att.super_tip:
                        wrapped_tip = textwrap.fill(f"💡 Super Tip: {att.super_tip}", width=70)
                        fig_prog.text(0.12, y_text, wrapped_tip, fontsize=11, color='#92400e', fontweight='normal', bbox=super_tip_bbox, va='top')
                        y_text -= 0.05 + (0.018 * len(wrapped_tip.split('\n')))
                        
                    if hasattr(att, 'behavioral_insights') and att.behavioral_insights and att.behavioral_insights.get('is_distressed'):
                        conf = att.behavioral_insights.get('confidence_score', 'N/A')
                        wrapped_behavior = textwrap.fill(f"🧠 CLINICAL AUDIO INSIGHT: Acoustic patterns suggest elevated distress or vocal agitation (Confidence: {conf}%). Consider pausing or trying a lower level.", width=70)
                        fig_prog.text(0.12, y_text, wrapped_behavior, fontsize=11, color='#6b21a8', fontweight='normal', bbox=distress_bbox, va='top')
                        y_text -= 0.05 + (0.018 * len(wrapped_behavior.split('\n')))
                        
                    if att.clinical_alerts:
                        for alert in att.clinical_alerts:
                            msg = alert.get('message', '')
                            icon_str = alert.get('icon', '🚨')
                            
                            # Fallback logic to detect alert type by message/icon if type is missing
                            alert_type = alert.get('type')
                            if not alert_type:
                                if 'Volume' in msg or 'louder' in msg.lower(): alert_type = 'volume'
                                elif 'Repetition' in msg: alert_type = 'repetition'
                                else: alert_type = 'repetition' # default warning
                            
                            if alert_type == 'distress':
                                icon = "🧠"
                                title = "CLINICAL AUDIO INSIGHT"
                                color = '#6b21a8'
                                bbox = distress_bbox
                            elif alert_type == 'volume':
                                icon = "🔊"
                                title = "Low Volume"
                                color = '#b91c1c'
                                bbox = repetition_bbox
                            else:
                                icon = icon_str if icon_str else "🔁"
                                title = "Repetition detected" if "epetition" in msg else "Clinical Alert"
                                color = '#b91c1c'
                                bbox = repetition_bbox
                                
                            wrapped_alert = textwrap.fill(f"{title}: {msg}", width=70)
                            
                            if y_text < 0.15: # Early page break inside alerts if needed
                                pdf.savefig(fig_prog)
                                plt.close(fig_prog)
                                fig_prog = plt.figure(figsize=(8.5, 11))
                                y_text = 0.90
                                fig_prog.text(0.1, y_text, "Detailed Attempt Feedback (Cont.):", fontsize=16, fontweight='bold')
                                y_text -= 0.06
                                fig_prog.text(0.1, y_text, f"Attempt #{attempt_num} (Cont.)", fontsize=12, fontweight='bold', color='#1e293b')
                                y_text -= 0.04
                                
                            fig_prog.text(0.12, y_text, wrapped_alert, fontsize=11, color=color, fontweight='normal', bbox=bbox, va='top')
                            y_text -= 0.05 + (0.018 * len(wrapped_alert.split('\n')))
                            
                    y_text -= 0.04
                    
                pdf.savefig(fig_prog)
                plt.close(fig_prog)

        buffer.seek(0)
        return buffer
