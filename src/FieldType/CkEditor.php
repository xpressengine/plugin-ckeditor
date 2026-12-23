<?php
/**
 * CkEditor
 *
 * PHP version 7
 *
 * @category    CkEditor
 * @package     Xpressengine\Plugins\CkEditor
 * @author      XE Developers <developers@xpressengine.com>
 * @copyright   2019 Copyright XEHub Corp. <https://www.xehub.io>
 * @license     http://www.gnu.org/licenses/lgpl-3.0-standalone.html LGPL
 * @link        https://xpressengine.io
 */

namespace Xpressengine\Plugins\CkEditor\FieldType;

use Xpressengine\DynamicField\AbstractType;
use Xpressengine\DynamicField\ColumnEntity;
use Xpressengine\DynamicField\ColumnDataType;
use Xpressengine\Config\ConfigEntity;
use Xpressengine\Plugins\CkEditor\Editors\CkEditor as CkEditorComponent;
use Xpressengine\Plugins\CkEditor\FieldSkin\CkEditorDefault;
use View;
use XeEditor;

/**
 * CkEditor
 *
 * @category    CkEditor
 * @package     Xpressengine\Plugins\CkEditor
 * @author      XE Developers <developers@xpressengine.com>
 * @copyright   2019 Copyright XEHub Corp. <https://www.xehub.io>
 * @license     http://www.gnu.org/licenses/lgpl-3.0-standalone.html LGPL
 * @link        https://xpressengine.io
 */
class CkEditor extends AbstractType
{
    /**
     * @var string
     */
    protected static $id = 'fieldType/ckeditor@CkEditor';

    protected $sortable = false;
    protected $searchable = true;
    protected $searchColumnNames = ['contents'];

    public function name()
    {
        return 'CK Editor';
    }

    public function description()
    {
        return '에디터';
    }

    /**
     * boot
     *
     * @return void
     */
    public static function boot()
    {
        /** @var \Xpressengine\Plugin\PluginRegister $register */
        $register = app('xe.pluginRegister');
        $register->add(CkEditorDefault::class);
        CkEditorDefault::boot();
    }

    public function getColumns()
    {
        return ['contents' => new ColumnEntity('contents', ColumnDataType::TEXT)];
    }

    public function getSettingsRules()
    {
        return [];
    }

    /**
     * Dynamic Field 설정 페이지에서 각 fieldType 에 필요한 설정 등록 페이지 반환
     * return html tag string
     *
     * @param ConfigEntity|null $config config entity
     * @return string
     */
    public function getSettingsView(?ConfigEntity $config = null)
    {
        return View::make('ckeditor::views/FieldType/CkEditor/settings', [
            'config' => $config,
        ])->render();
    }

    /**
     * get manage uri
     *
     * @return null|string
     */
    public static function getSettingsURI()
    {
        return null;
    }

    public function create(ColumnEntity $column)
    {
        parent::create($column);

        XeEditor::setInstance($this->config->get('group') . '_' . $this->config->get('id'), CkEditorComponent::getId());
    }
}
