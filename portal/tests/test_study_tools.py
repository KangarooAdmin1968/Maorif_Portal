"""📖 Маводи маълумотӣ — public student reference tools.

Every page in the section is fully static: anonymous users must reach
them without login and the views run zero database queries, so the
section adds no measurable load to the shared box."""
from django.test import TestCase
from django.urls import reverse


class StudyToolsTests(TestCase):
    def test_index_public(self):
        r = self.client.get(reverse('study_tools'))
        self.assertEqual(r.status_code, 200)
        self.assertContains(r, 'Маводи маълумотӣ')
        self.assertContains(r, reverse('mendeleev'))
        self.assertContains(r, reverse('tools'))
        self.assertContains(r, reverse('formulas'))
        self.assertContains(r, reverse('countries'))

    def test_tools_public(self):
        r = self.client.get(reverse('tools'))
        self.assertEqual(r.status_code, 200)
        for marker in ('Ҳисобкунак', 'Андозаҳо', 'Ҷадвали зарб', 'Машқ'):
            self.assertContains(r, marker)

    def test_formulas_public(self):
        r = self.client.get(reverse('formulas'))
        self.assertEqual(r.status_code, 200)
        for marker in ('Математика', 'Физика', 'Теоремаи Виет',
                       'Қонуни Ом', 'Формулаҳои кӯтоҳи зарб',
                       'Тригонометрия', 'Энергияи кинетикӣ'):
            self.assertContains(r, marker)

    def test_countries_public(self):
        r = self.client.get(reverse('countries'))
        self.assertEqual(r.status_code, 200)
        for marker in ('Давлат', 'Пойтахт', 'Қитъа', 'Тоҷикистон',
                       'Душанбе', 'Фаластин', 'Аврупо', 'Уқёнусия',
                       'id="world-map"', 'data-view="map"', 'Ҳамсарҳадон'):
            self.assertContains(r, marker)

    def test_mendeleev_public(self):
        r = self.client.get(reverse('mendeleev'))
        self.assertEqual(r.status_code, 200)
        for marker in ('Ҳидроген', 'Оганесон', 'Сурб', 'Лантаноидҳо',
                       'Актиноидҳо', 'Массаи атомӣ', 'Валентӣ'):
            self.assertContains(r, marker)

    def test_drawer_shows_link_anonymous(self):
        r = self.client.get(reverse('dashboard'))
        self.assertContains(r, reverse('study_tools'))
