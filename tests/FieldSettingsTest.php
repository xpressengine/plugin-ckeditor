<?php

namespace Tests\Feature;

use Tests\TestCase;
use Xpressengine\Config\ConfigEntity;
use Xpressengine\Plugins\CkEditor\FieldSkin\CkEditorDefault;
use Xpressengine\Plugins\CkEditor\FieldType\CkEditor;

class FieldSettingsTest extends TestCase
{
    public function testOnlySavedFieldsLinkToTheirEditorSettings(): void
    {
        $handler = app('xe.dynamicField');
        $field = new CkEditor($handler);
        $skin = new CkEditorDefault($handler);

        $this->assertSame('', trim($field->getSettingsView(null)));
        $this->assertStringContainsString('스킨', $skin->settings(null));

        $config = new ConfigEntity();
        $config->set('group', 'profile');
        $config->set('id', 'biography');

        $url = route('settings.editor.setting.detail', 'profile_biography');
        $this->assertStringContainsString('href="'.$url.'"', $field->getSettingsView($config));
    }

    public function testRequiredFieldValidatesItsContents(): void
    {
        $field = new CkEditor(app('xe.dynamicField'));
        $config = new ConfigEntity();
        $config->set('id', 'biography');
        $config->set('required', true);
        $field->setConfig($config);

        $validator = app('validator');
        $rules = $field->getRules();

        $this->assertTrue($validator->make([], $rules)->errors()->has('biography_contents'));
        $this->assertTrue($validator->make(['biography_contents' => '<p>Biography</p>'], $rules)->passes());
    }
}
