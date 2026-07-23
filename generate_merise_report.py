from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY

output = 'rapport_appfacelike.pdf'
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='TitleStyle', parent=styles['Title'], fontSize=22, alignment=TA_CENTER, spaceAfter=16))
styles.add(ParagraphStyle(name='BodyStyle', parent=styles['BodyText'], fontSize=11, leading=14, alignment=TA_JUSTIFY))

story = []
story.append(Paragraph('Rapport complet du projet FaceLike', styles['TitleStyle']))
story.append(Spacer(1, 12))
story.append(Paragraph('Application de réseau social web développée en Node.js, Express, MySQL et Socket.IO.', styles['BodyStyle']))
story.append(Spacer(1, 12))
story.append(Paragraph('Ce rapport décrit la structure, les fonctionnalités, l’architecture technique, la conformité aux consignes et les améliorations apportées.', styles['BodyStyle']))
story.append(Spacer(1, 12))
story.append(Paragraph('Le projet suit une architecture MVC claire et respecte les exigences de séparation des responsabilités entre routes, contrôleurs, modèles et middleware.', styles['BodyStyle']))
story.append(Spacer(1, 12))
story.append(Paragraph('Documentation Merise : le cahier des charges demande les livrables de modélisation Merise, tels que le diagramme de cas d’ utilisation, le diagramme de classes, le diagramme de séquence et le diagramme d’activité.', styles['BodyStyle']))
story.append(Spacer(1, 12))
story.append(Paragraph('Les diagrammes Merise doivent être produits séparément à partir des entités et des relations présentes dans `database/schema.sql` et du modèle fonctionnel de l’application.', styles['BodyStyle']))

pdf = SimpleDocTemplate(output, pagesize=A4, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
pdf.build(story)
print(f'PDF généré : {output}')
